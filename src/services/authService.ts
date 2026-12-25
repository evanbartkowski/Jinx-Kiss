import { app, auth, db } from '../config/firebase';
import {
  signInWithEmailAndPassword,
  signInWithCustomToken,
  signOut,
  onAuthStateChanged,
  getIdTokenResult,
  reauthenticateWithCredential,
  EmailAuthProvider,
  updatePassword,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { UserProfile } from '../types/user';

const LOCAL_SESSION_KEY = 'jinxkiss_session_v1';
const LOCAL_USERS_KEY = 'jinxkiss_local_users_v1';

function randomHex(bytes = 12): string {
  const buf = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < bytes; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(buf).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function callAuthFunction<TReq, TRes>(name: string, payload: TReq): Promise<TRes | null> {
  if (!app || (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test')) {
    return null;
  }
  try {
    const { getFunctions, httpsCallable } = await import('firebase/functions');
    const functions = getFunctions(app);
    const fn = httpsCallable<TReq, TRes>(functions, name);
    const res = await fn(payload);
    return res.data;
  } catch (err: any) {
    // Re-throw explicit application errors from the Cloud Function
    const code = String(err?.code || '');
    if (
      code === 'functions/already-exists' ||
      code === 'functions/invalid-argument' ||
      code === 'functions/unauthenticated' ||
      code === 'functions/permission-denied' ||
      code === 'functions/resource-exhausted'
    ) {
      throw new Error(err?.message || 'Authentication error.');
    }
    // Network / undeployed function — allow graceful local fallback
    return null;
  }
}

async function hashPasswordWebCrypto(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const rawKey = await crypto.subtle.exportKey('raw', derivedKey);
  return Array.from(new Uint8Array(rawKey))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export class AuthService {
  private currentUserProfile: UserProfile | null = null;
  private listeners: ((user: UserProfile | null) => void)[] = [];

  constructor() {
    this.restoreSession();
    if (auth) {
      onAuthStateChanged(auth, (user) => {
        if (user) {
          void this.restoreFirebaseAdmin(user).catch(() => {
            if (this.currentUserProfile?.role === 'admin') this.saveSession(null);
          });
        } else if (this.currentUserProfile?.role === 'admin') {
          this.saveSession(null);
        }
      });
    }
  }

  private restoreSession() {
    try {
      const stored = localStorage.getItem(LOCAL_SESSION_KEY);
      if (stored) {
        const profile = JSON.parse(stored);
        // Browser storage cannot grant administrative permissions.
        this.currentUserProfile = profile.role === 'admin' ? null : profile;
      }
    } catch (e) {
      console.warn('Failed to parse local session', e);
    }
  }

  private saveSession(profile: UserProfile | null) {
    this.currentUserProfile = profile;
    if (profile) {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
    this.notifyListeners();
  }

  public onProfileChange(callback: (user: UserProfile | null) => void) {
    this.listeners.push(callback);
    callback(this.currentUserProfile);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  private notifyListeners() {
    this.listeners.forEach((cb) => cb(this.currentUserProfile));
  }

  public getCurrentUser(): UserProfile | null {
    return this.currentUserProfile;
  }

  public isAuthenticated(): boolean {
    return !!this.currentUserProfile;
  }

  public isAdmin(): boolean {
    return this.currentUserProfile?.role === 'admin';
  }

  private async restoreFirebaseAdmin(user: User): Promise<UserProfile | null> {
    const token = await getIdTokenResult(user);
    if (token.claims.role !== 'admin' || auth.currentUser?.uid !== user.uid) return null;
    const snapshot = await getDoc(doc(db, 'users', user.uid));
    if (auth.currentUser?.uid !== user.uid) return null;
    const profile: UserProfile = {
      ...(snapshot.exists() ? snapshot.data() : {}),
      uid: user.uid,
      username: 'admin',
      role: 'admin',
      createdAt: snapshot.data()?.createdAt || Date.now(),
      requiresPasswordChange: false,
    };
    this.saveSession(profile);
    return profile;
  }

  async requireAdmin(): Promise<void> {
    if (!auth?.currentUser || (await getIdTokenResult(auth.currentUser)).claims.role !== 'admin') {
      throw new Error('Sign in with the administrator account to manage content.');
    }
  }

  async register(username: string, password: string): Promise<UserProfile> {
    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      throw new Error('Username must be at least 3 characters.');
    }
    if (password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }
    if (password.length > 256) {
      throw new Error('Password must be 256 characters or fewer.');
    }

    const normalized = cleanUsername.toLowerCase();
    if (normalized === 'admin') throw new Error('This username is reserved for the administrator.');
    if (auth?.currentUser) await signOut(auth);

    // Try server-backed Cloud Function first so accounts persist across devices
    const cloud = await callAuthFunction<{ username: string; password: string }, { customToken: string; user: UserProfile }>(
      'registerUser',
      { username: cleanUsername, password }
    );
    if (cloud?.customToken && cloud.user && auth) {
      await signInWithCustomToken(auth, cloud.customToken);
      const profile: UserProfile = { ...cloud.user, role: 'user' };
      this.saveSession(profile);
      return profile;
    }

    // Local fallback when offline or Cloud Functions are not deployed
    const localUsers = this.getLocalUsers();
    if (localUsers[normalized]) {
      throw new Error('This username is already taken.');
    }

    const salt = crypto.randomUUID();
    const hash = await hashPasswordWebCrypto(password, salt);
    const uid = 'user_' + randomHex(12);

    const profile: UserProfile = {
      uid,
      username: cleanUsername,
      role: 'user',
      createdAt: Date.now(),
      stats: {
        customDecksCount: 0,
        publishedDecksCount: 0,
        pendingSubmissionsCount: 0,
        approvedSubmissionsCount: 0,
      },
    };

    localUsers[normalized] = {
      uid,
      username: cleanUsername,
      salt,
      hash,
      role: 'user',
      createdAt: profile.createdAt,
      requiresPasswordChange: false,
    };
    this.saveLocalUsers(localUsers);

    // Only attempt Firestore profile write when Firebase Auth matches uid
    try {
      if (db && auth?.currentUser?.uid === uid) {
        await setDoc(doc(db, 'users', uid), profile);
      }
    } catch (e) {
      console.warn('Firestore write fallback:', e);
    }

    this.saveSession(profile);
    return profile;
  }

  async login(username: string, password: string): Promise<UserProfile> {
    if (password.length > 256) {
      throw new Error('Invalid username or password.');
    }
    const normalized = username.trim().toLowerCase();
    if (normalized === 'admin') {
      try {
        const credential = await signInWithEmailAndPassword(auth, 'admin@jinxkiss.com', password);
        const profile = await this.restoreFirebaseAdmin(credential.user);
        if (!profile) {
          await signOut(auth);
          throw new Error('This account does not have administrator permissions.');
        }
        return profile;
      } catch (error: any) {
        if (['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password', 'auth/invalid-email'].includes(error.code)) {
          throw new Error('Invalid username or password.');
        }
        throw error;
      }
    }

    // Try Cloud Function login first
    const cloud = await callAuthFunction<{ username: string; password: string }, { customToken: string; user: UserProfile }>(
      'loginUser',
      { username: username.trim(), password }
    );
    if (cloud?.customToken && cloud.user && auth) {
      await signInWithCustomToken(auth, cloud.customToken);
      const profile: UserProfile = { ...cloud.user, role: 'user' };
      this.saveSession(profile);
      return profile;
    }

    const localUsers = this.getLocalUsers();
    const storedUser = localUsers[normalized];
    if (!storedUser) {
      throw new Error('Invalid username or password.');
    }

    if (storedUser.isBanned) {
      throw new Error(`Your account has been suspended: ${storedUser.banReason || 'Rule violation'}`);
    }

    const computedHash = await hashPasswordWebCrypto(password, storedUser.salt);
    if (computedHash !== storedUser.hash) {
      throw new Error('Invalid username or password.');
    }
    if (auth?.currentUser) await signOut(auth);

    const profile: UserProfile = {
      uid: storedUser.uid,
      username: storedUser.username,
      role: 'user',
      requiresPasswordChange: storedUser.requiresPasswordChange,
      createdAt: storedUser.createdAt,
      stats: {
        customDecksCount: 0,
        publishedDecksCount: 0,
        pendingSubmissionsCount: 0,
        approvedSubmissionsCount: 0,
      },
    };

    try {
      if (db && auth?.currentUser?.uid === storedUser.uid) {
        const docSnap = await getDoc(doc(db, 'users', storedUser.uid));
        if (docSnap.exists()) {
          const cloudData = docSnap.data() as UserProfile;
          profile.stats = cloudData.stats || profile.stats;
        }
      }
    } catch {
      // Offline fallback
    }

    this.saveSession(profile);
    return profile;
  }

  async logout(): Promise<void> {
    try {
      if (auth) await signOut(auth);
    } catch {
      // Ignore
    }
    this.saveSession(null);
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    if (!this.currentUserProfile) {
      throw new Error('You must be signed in.');
    }
    if (this.isAdmin()) {
      await this.requireAdmin();
      if (newPassword.length < 6) throw new Error('New administrator passwords must be at least 6 characters.');
      const user = auth.currentUser!;
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, oldPassword));
      await updatePassword(user, newPassword);
      return;
    }
    if (newPassword.length < 4) {
      throw new Error('New password must be at least 4 characters.');
    }
    if (newPassword.length > 256) {
      throw new Error('Password must be 256 characters or fewer.');
    }

    if (auth?.currentUser?.uid === this.currentUserProfile.uid) {
      const cloud = await callAuthFunction<{ oldPassword: string; newPassword: string }, { success: boolean }>(
        'changePassword',
        { oldPassword, newPassword }
      );
      if (cloud?.success) {
        this.saveSession({ ...this.currentUserProfile, requiresPasswordChange: false });
        return;
      }
    }

    const normalized = this.currentUserProfile.username.toLowerCase();
    const localUsers = this.getLocalUsers();
    const storedUser = localUsers[normalized];
    if (!storedUser) {
      throw new Error('Account record not found.');
    }

    const oldHash = await hashPasswordWebCrypto(oldPassword, storedUser.salt);
    if (oldHash !== storedUser.hash) {
      throw new Error('Current password is incorrect.');
    }

    const newSalt = crypto.randomUUID();
    const newHash = await hashPasswordWebCrypto(newPassword, newSalt);

    storedUser.salt = newSalt;
    storedUser.hash = newHash;
    storedUser.requiresPasswordChange = false;
    localUsers[normalized] = storedUser;
    this.saveLocalUsers(localUsers);

    this.saveSession({ ...this.currentUserProfile, requiresPasswordChange: false });
  }

  async deleteAccount(password: string): Promise<void> {
    if (!this.currentUserProfile) {
      throw new Error('You must be signed in.');
    }
    if (this.isAdmin()) throw new Error('The administrator account must be managed in Firebase Authentication.');

    if (auth?.currentUser?.uid === this.currentUserProfile.uid) {
      const cloud = await callAuthFunction<{ password: string }, { success: boolean }>(
        'deleteAccount',
        { password }
      );
      if (cloud?.success) {
        await this.logout();
        return;
      }
    }

    const normalized = this.currentUserProfile.username.toLowerCase();
    const localUsers = this.getLocalUsers();
    const storedUser = localUsers[normalized];
    if (!storedUser) {
      throw new Error('Account record not found.');
    }

    const computedHash = await hashPasswordWebCrypto(password, storedUser.salt);
    if (computedHash !== storedUser.hash) {
      throw new Error('Incorrect password.');
    }

    delete localUsers[normalized];
    this.saveLocalUsers(localUsers);

    try {
      if (db && auth?.currentUser?.uid === this.currentUserProfile.uid) {
        await deleteDoc(doc(db, 'users', this.currentUserProfile.uid));
      }
    } catch {
      // Fallback
    }

    this.saveSession(null);
  }

  private getLocalUsers(): Record<string, any> {
    try {
      const raw = localStorage.getItem(LOCAL_USERS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private saveLocalUsers(users: Record<string, any>) {
    try {
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    } catch (e) {
      console.warn('Failed to save local users', e);
    }
  }
}

export const authService = new AuthService();
