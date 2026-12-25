const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const crypto = require('crypto');

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// Strong password hashing using memory-hard scrypt with unique salt
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `${salt}:${derivedKey.toString('hex')}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string') return false;
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derivedKey = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  const keyBuffer = Buffer.from(key, 'hex');
  if (derivedKey.length !== keyBuffer.length) return false;
  return crypto.timingSafeEqual(derivedKey, keyBuffer);
}

// Firestore-backed rate limiter (survives cold starts and multiple instances)
async function checkRateLimit(key, maxAttempts = 8, windowMs = 60000) {
  const safeKey = crypto.createHash('sha256').update(key).digest('hex');
  const ref = db.collection('rate_limits').doc(safeKey);
  const now = Date.now();
  try {
    return await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() : null;
      if (!data || now > data.resetAt) {
        tx.set(ref, { count: 1, resetAt: now + windowMs });
        return true;
      }
      if (data.count >= maxAttempts) {
        return false;
      }
      tx.update(ref, { count: data.count + 1 });
      return true;
    });
  } catch (err) {
    console.error('Rate limit transaction failed:', err?.code || 'unknown');
    return false;
  }
}

/**
 * Register user with username & password (no email required)
 */
exports.registerUser = onCall({ cors: true }, async (request) => {
  const { username, password } = request.data || {};
  if (!username || typeof username !== 'string' || username.trim().length < 3 || username.trim().length > 32) {
    throw new HttpsError('invalid-argument', 'Username must be between 3 and 32 characters.');
  }
  if (!password || typeof password !== 'string' || password.length < 6 || password.length > 256) {
    throw new HttpsError('invalid-argument', 'Password must be between 6 and 256 characters.');
  }

  const cleanUsername = username.trim();
  const normalized = cleanUsername.toLowerCase();
  if (normalized === 'admin') {
    throw new HttpsError('permission-denied', 'This username is reserved.');
  }

  const ip = request.rawRequest?.ip || 'anonymous';
  if (!(await checkRateLimit(`reg:${ip}`, 5, 60000))) {
    throw new HttpsError('resource-exhausted', 'Too many registration attempts. Please try again shortly.');
  }

  const usernameRef = db.collection('usernames').doc(normalized);
  const uid = 'user_' + crypto.randomBytes(12).toString('hex');
  const passwordHash = hashPassword(password);
  const createdAt = Date.now();

  await db.runTransaction(async (tx) => {
    const userDoc = await tx.get(usernameRef);
    if (userDoc.exists) {
      throw new HttpsError('already-exists', 'This username is already taken.');
    }
    tx.set(usernameRef, { uid, username: cleanUsername, createdAt: admin.firestore.FieldValue.serverTimestamp() });
    tx.set(db.collection('users').doc(uid), {
      uid,
      username: cleanUsername,
      role: 'user',
      createdAt,
      stats: {
        customDecksCount: 0,
        publishedDecksCount: 0,
        pendingSubmissionsCount: 0,
        approvedSubmissionsCount: 0,
      },
    });
    tx.set(db.collection('credentials').doc(uid), {
      uid,
      username: cleanUsername,
      normalizedUsername: normalized,
      passwordHash,
      role: 'user',
      requiresPasswordChange: false,
      updatedAt: createdAt,
    });
  });

  const customToken = await admin.auth().createCustomToken(uid, { role: 'user', username: cleanUsername });

  return {
    customToken,
    user: {
      uid,
      username: cleanUsername,
      role: 'user',
      createdAt,
    },
  };
});

/**
 * Login with username and password (uniform error to avoid username enumeration)
 */
exports.loginUser = onCall({ cors: true }, async (request) => {
  const { username, password } = request.data || {};
  if (!username || typeof username !== 'string' || username.length > 64 || !password || typeof password !== 'string' || password.length > 256) {
    throw new HttpsError('invalid-argument', 'Valid username and password are required.');
  }

  const normalized = username.trim().toLowerCase();
  const ip = request.rawRequest?.ip || 'anonymous';
  if (!(await checkRateLimit(`login:${ip}:${normalized}`, 10, 60000))) {
    throw new HttpsError('resource-exhausted', 'Too many failed attempts. Please wait 1 minute.');
  }

  const usernameDoc = await db.collection('usernames').doc(normalized).get();
  if (!usernameDoc.exists) {
    throw new HttpsError('unauthenticated', 'Invalid username or password.');
  }

  const uid = usernameDoc.data().uid;
  const credDoc = await db.collection('credentials').doc(uid).get();
  if (!credDoc.exists) {
    throw new HttpsError('unauthenticated', 'Invalid username or password.');
  }

  const credData = credDoc.data();
  if (credData.isBanned) {
    throw new HttpsError('permission-denied', `Your account has been suspended: ${credData.banReason || 'Rule violation'}`);
  }

  const isValid = verifyPassword(password, credData.passwordHash);
  if (!isValid) {
    throw new HttpsError('unauthenticated', 'Invalid username or password.');
  }

  const userDoc = await db.collection('users').doc(uid).get();
  const profile = userDoc.exists ? userDoc.data() : { uid, username: credData.username, role: credData.role };

  const customToken = await admin.auth().createCustomToken(uid, {
    role: credData.role,
    username: credData.username,
  });

  return {
    customToken,
    user: {
      ...profile,
      requiresPasswordChange: !!credData.requiresPasswordChange,
    },
  };
});

/**
 * Change password
 */
exports.changePassword = onCall({ cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  if (!(await checkRateLimit(`pw:${uid}`, 6, 60000))) {
    throw new HttpsError('resource-exhausted', 'Too many password change attempts. Please wait a minute.');
  }

  const { oldPassword, newPassword } = request.data || {};
  if (typeof oldPassword !== 'string' || oldPassword.length > 256) {
    throw new HttpsError('invalid-argument', 'Current password is required.');
  }
  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 256) {
    throw new HttpsError('invalid-argument', 'New password must be between 6 and 256 characters.');
  }

  const credDoc = await db.collection('credentials').doc(uid).get();
  if (!credDoc.exists) {
    throw new HttpsError('not-found', 'User credentials not found.');
  }

  const credData = credDoc.data();
  if (!verifyPassword(oldPassword, credData.passwordHash)) {
    throw new HttpsError('unauthenticated', 'Current password is incorrect.');
  }

  const newHash = hashPassword(newPassword);
  await db.collection('credentials').doc(uid).update({
    passwordHash: newHash,
    requiresPasswordChange: false,
    updatedAt: Date.now(),
  });

  return { success: true };
});

/**
 * Delete account and clean up owned private decks & sessions
 */
exports.deleteAccount = onCall({ cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  if (!(await checkRateLimit(`del:${uid}`, 5, 60000))) {
    throw new HttpsError('resource-exhausted', 'Too many attempts. Please wait a minute.');
  }

  const { password } = request.data || {};
  if (typeof password !== 'string' || password.length > 256) {
    throw new HttpsError('invalid-argument', 'Password is required.');
  }

  const credDoc = await db.collection('credentials').doc(uid).get();
  if (!credDoc.exists) {
    throw new HttpsError('not-found', 'User credentials not found.');
  }

  const credData = credDoc.data();
  if (!verifyPassword(password, credData.passwordHash)) {
    throw new HttpsError('unauthenticated', 'Incorrect password.');
  }

  const refsToDelete = [
    db.collection('credentials').doc(uid),
    db.collection('users').doc(uid),
    db.collection('usernames').doc(credData.normalizedUsername),
  ];

  const userDecks = await db.collection('custom_decks').where('creatorUid', '==', uid).get();
  userDecks.forEach((docSnap) => refsToDelete.push(docSnap.ref));

  const userSessions = await db.collection('user_sessions').where('userId', '==', uid).get();
  userSessions.forEach((docSnap) => refsToDelete.push(docSnap.ref));

  // Commit in chunks under Firestore's 500-operation batch limit
  for (let i = 0; i < refsToDelete.length; i += 450) {
    const batch = db.batch();
    refsToDelete.slice(i, i + 450).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  try {
    await admin.auth().deleteUser(uid);
  } catch (err) {
    console.warn('Auth deleteUser skipped for custom-token uid:', err?.code || 'unknown');
  }

  return { success: true };
});

/**
 * Admin-only global user ban/unban
 */
exports.setUserBanStatus = onCall({ cors: true }, async (request) => {
  if (!request.auth || request.auth.token?.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Administrator access required.');
  }
  const { username, isBanned, reason } = request.data || {};
  if (!username || typeof username !== 'string' || username.length > 64) {
    throw new HttpsError('invalid-argument', 'Valid username is required.');
  }
  if (typeof isBanned !== 'boolean') {
    throw new HttpsError('invalid-argument', 'isBanned must be a boolean.');
  }
  const normalized = username.trim().toLowerCase();
  const usernameDoc = await db.collection('usernames').doc(normalized).get();
  if (!usernameDoc.exists) {
    throw new HttpsError('not-found', 'User not found.');
  }
  const uid = usernameDoc.data().uid;
  const batch = db.batch();
  batch.update(db.collection('credentials').doc(uid), {
    isBanned,
    banReason: isBanned ? String(reason || 'Rule violation').slice(0, 200) : admin.firestore.FieldValue.delete(),
  });
  batch.update(db.collection('users').doc(uid), {
    isBanned,
    banReason: isBanned ? String(reason || 'Rule violation').slice(0, 200) : admin.firestore.FieldValue.delete(),
  });
  await batch.commit();
  if (isBanned) {
    try {
      await admin.auth().revokeRefreshTokens(uid);
    } catch {
      // Ignore if Auth record does not exist yet
    }
  }
  return { success: true };
});
