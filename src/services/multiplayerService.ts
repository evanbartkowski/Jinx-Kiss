import { db } from '../config/firebase';
import {
  doc,
  collection,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  writeBatch,
  onSnapshot,
  deleteDoc,
  increment,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { GameId, PartyModeConfig, PromptItem, PlayMode } from '../types/game';

export const ROOM_AVATAR_EMOJIS = [
  '💋', '😈', '🦊', '😼', '😇', '🧛', '🌶️',
  '🐸', '🦝', '👽', '👻', '💀', '🫠',
  '🔥', '🤡', '🦄', '🤖', '👑',
];
export const ROOM_AVATAR_COLORS = [
  '#FF4DA6', '#F43F5E', '#FB923C', '#C084FC', '#FDE047', '#FB7185', '#F97316',
  '#4ADE80', '#38BDF8', '#5EEAD4', '#A5B4FC', '#F472B6', '#FBBF24',
  '#FB7185', '#22D3EE', '#E879F9', '#38BDF8', '#FACC15',
];

export const MAX_ROOM_PLAYERS = 24;

export interface MultiplayerPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isSpectator?: boolean;
  avatarEmoji?: string;
  avatarColor?: string;
  score: number;
  currentVote?: string | number | null;
  currentAnswer?: string | null;
  hasSubmitted?: boolean;
  submittedRound?: number;
  lastSeen: number;
}

export interface RoomReaction {
  id: string;
  emoji: string;
  senderName: string;
  createdAt: number;
}

export interface RoomOutcomeEvent {
  type: 'done' | 'chicken' | 'reveal' | 'round-win';
  playerName: string;
  delta: number;
  seq: number;
}

export interface MultiplayerRoom {
  roomCode: string;
  hostId: string;
  hostName: string;
  status: 'lobby' | 'playing' | 'finished' | 'ended';
  playMode?: PlayMode;
  currentGameId: GameId;
  currentPrompt: PromptItem | null;
  currentRound: number;
  revealResults: boolean;
  autoReveal?: boolean;
  todPhase?: 'choosing' | 'active';
  todChoice?: 'truth' | 'dare' | 'double-dare' | null;
  turnPlayerId?: string | null;
  lastOutcome?: RoomOutcomeEvent | null;
  timerEndsAt?: number | null;
  config: PartyModeConfig;
  createdAt: number;
  updatedAt: number;
}

export interface RoomJoinOptions {
  avatarEmoji?: string;
  avatarColor?: string;
  isSpectator?: boolean;
}

const ROOM_SESSION_KEY = 'jinxkiss_mp_session_v1';

// In-memory fallback state for tests and environments without Firebase configured
const fallbackRooms = new Map<string, MultiplayerRoom>();
const fallbackPlayers = new Map<string, Map<string, MultiplayerPlayer>>();
const fallbackReactions = new Map<string, RoomReaction[]>();
const fallbackRoomListeners = new Map<string, Set<(room: MultiplayerRoom | null) => void>>();
const fallbackPlayerListeners = new Map<string, Set<(players: MultiplayerPlayer[]) => void>>();
const fallbackReactionListeners = new Map<string, Set<(reactions: RoomReaction[]) => void>>();

function notifyFallbackRoom(code: string) {
  const room = fallbackRooms.get(code) || null;
  fallbackRoomListeners.get(code)?.forEach((cb) => cb(room ? { ...room } : null));
}

function notifyFallbackPlayers(code: string) {
  const map = fallbackPlayers.get(code);
  const list = map ? Array.from(map.values()).map((p) => ({ ...p })) : [];
  fallbackPlayerListeners.get(code)?.forEach((cb) => cb(list));
}

function notifyFallbackReactions(code: string) {
  const list = fallbackReactions.get(code) || [];
  fallbackReactionListeners.get(code)?.forEach((cb) => cb([...list]));
}

function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < length; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  return buf;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(randomBytes(5)).map((b) => chars[b % chars.length]).join('');
}

function generateId(prefix: string): string {
  const hex = Array.from(randomBytes(6)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now().toString(36)}_${hex}`;
}

export function extractRoomCode(input: string): string {
  const raw = input.trim();
  const match = raw.match(/room\/([A-Za-z0-9]{5,8})/i);
  const code = match ? match[1] : raw;
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function pickRandomAvatar(seed?: number) {
  const idx = seed !== undefined ? seed : randomBytes(1)[0];
  return {
    avatarEmoji: ROOM_AVATAR_EMOJIS[idx % ROOM_AVATAR_EMOJIS.length],
    avatarColor: ROOM_AVATAR_COLORS[idx % ROOM_AVATAR_COLORS.length],
  };
}

function dedupeDisplayName(desired: string, existingNames: string[]): string {
  const clean = desired.trim().slice(0, 32) || 'Player';
  const taken = new Set(existingNames.map((n) => n.trim().toLowerCase()));
  if (!taken.has(clean.toLowerCase())) return clean;
  for (let i = 2; i < 100; i++) {
    const suffix = ` ${i}`;
    const candidate = `${clean.slice(0, 32 - suffix.length)}${suffix}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
  return clean;
}

function sortPlayersStable(list: MultiplayerPlayer[]): MultiplayerPlayer[] {
  return [...list].sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
}

async function resetPlayersInRoom(cleanCode: string, resetScores = false): Promise<void> {
  const pMap = fallbackPlayers.get(cleanCode);
  if (pMap) {
    pMap.forEach((p) => {
      p.currentVote = null;
      p.currentAnswer = null;
      p.hasSubmitted = false;
      p.submittedRound = 0;
      if (resetScores) p.score = 0;
    });
    notifyFallbackPlayers(cleanCode);
  }

  if (!db) return;
  const playersCol = collection(db, 'rooms', cleanCode, 'players');
  const snap = await getDocs(playersCol);
  if (snap.empty) return;

  const docs = snap.docs;
  const chunkSize = 400;
  for (let i = 0; i < docs.length; i += chunkSize) {
    const batch = writeBatch(db);
    docs.slice(i, i + chunkSize).forEach((d) => {
      const payload: Record<string, unknown> = {
        currentVote: null,
        currentAnswer: null,
        hasSubmitted: false,
        submittedRound: 0,
      };
      if (resetScores) payload.score = 0;
      batch.update(d.ref, payload);
    });
    await batch.commit();
  }
}

export const multiplayerService = {
  saveSession(roomCode: string, playerId: string, playerName: string) {
    try {
      sessionStorage.setItem(
        ROOM_SESSION_KEY,
        JSON.stringify({ roomCode: extractRoomCode(roomCode), playerId, playerName })
      );
    } catch {
      // Ignore storage restrictions
    }
  },

  loadSession(expectedRoomCode?: string): { roomCode: string; playerId: string; playerName: string } | null {
    try {
      const raw = sessionStorage.getItem(ROOM_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.roomCode || !parsed?.playerId) return null;
      const expected = expectedRoomCode ? extractRoomCode(expectedRoomCode) : '';
      if (expected && parsed.roomCode !== expected) return null;
      return parsed;
    } catch {
      return null;
    }
  },

  clearSession() {
    try {
      sessionStorage.removeItem(ROOM_SESSION_KEY);
    } catch {
      // Ignore
    }
  },

  async createRoom(
    hostName: string,
    config: PartyModeConfig,
    playMode: PlayMode = 'in-person',
    options?: RoomJoinOptions
  ): Promise<{ roomCode: string; playerId: string }> {
    const playerId = generateId('host');
    const cleanName = hostName.trim().slice(0, 40) || 'Host';
    const defaults = pickRandomAvatar();
    let roomCode = generateRoomCode();

    if (db) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const existing = await getDoc(doc(db, 'rooms', roomCode));
        if (!existing.exists()) break;
        roomCode = generateRoomCode();
      }
    }

    const now = Date.now();
    const roomData: MultiplayerRoom = {
      roomCode,
      hostId: playerId,
      hostName: cleanName,
      status: 'lobby',
      playMode: config.playMode || playMode || 'in-person',
      currentGameId: config.selectedGames[0] || 'truth-or-dare',
      currentPrompt: null,
      currentRound: 1,
      revealResults: false,
      autoReveal: true,
      todPhase: 'choosing',
      todChoice: null,
      turnPlayerId: null,
      lastOutcome: null,
      timerEndsAt: null,
      config,
      createdAt: now,
      updatedAt: now,
    };

    const hostPlayerData: MultiplayerPlayer = {
      id: playerId,
      name: cleanName,
      isHost: true,
      isSpectator: !!options?.isSpectator,
      avatarEmoji: options?.avatarEmoji || defaults.avatarEmoji,
      avatarColor: options?.avatarColor || defaults.avatarColor,
      score: 0,
      hasSubmitted: false,
      submittedRound: 0,
      lastSeen: now,
    };

    if (db) {
      const roomRef = doc(db, 'rooms', roomCode);
      await setDoc(roomRef, { ...roomData, serverCreatedAt: serverTimestamp() });
      const playerRef = doc(db, 'rooms', roomCode, 'players', playerId);
      await setDoc(playerRef, hostPlayerData);
      return { roomCode, playerId };
    }

    fallbackRooms.set(roomCode, roomData);
    const pMap = new Map<string, MultiplayerPlayer>();
    pMap.set(playerId, hostPlayerData);
    fallbackPlayers.set(roomCode, pMap);
    notifyFallbackRoom(roomCode);
    notifyFallbackPlayers(roomCode);

    return { roomCode, playerId };
  },

  async joinRoom(
    roomCode: string,
    playerName: string,
    options?: RoomJoinOptions
  ): Promise<{ playerId: string; playerName?: string; success: boolean; error?: string }> {
    const cleanCode = extractRoomCode(roomCode);
    if (cleanCode.length < 5) {
      return { playerId: '', success: false, error: 'Enter a valid 5-character room code.' };
    }

    const playerId = generateId('guest');
    const defaults = pickRandomAvatar();

    if (db) {
      try {
        const roomRef = doc(db, 'rooms', cleanCode);
        const snap = await getDoc(roomRef);
        if (!snap.exists()) {
          return { playerId: '', success: false, error: 'Room not found. Check the 5-character code and try again.' };
        }
        const data = snap.data() as MultiplayerRoom;
        if (data.status === 'ended') {
          return { playerId: '', success: false, error: 'This party room has already ended.' };
        }

        const playersSnap = await getDocs(collection(db, 'rooms', cleanCode, 'players'));
        if (playersSnap.size >= MAX_ROOM_PLAYERS) {
          return { playerId: '', success: false, error: `This room is full (max ${MAX_ROOM_PLAYERS} players).` };
        }
        const existingNames = playersSnap.docs.map((d) => String((d.data() as MultiplayerPlayer).name || ''));
        const uniqueName = dedupeDisplayName(playerName, existingNames);

        const newPlayer: MultiplayerPlayer = {
          id: playerId,
          name: uniqueName,
          isHost: false,
          isSpectator: false,
          avatarEmoji: options?.avatarEmoji || defaults.avatarEmoji,
          avatarColor: options?.avatarColor || defaults.avatarColor,
          score: 0,
          hasSubmitted: false,
          submittedRound: 0,
          lastSeen: Date.now(),
        };

        await setDoc(doc(db, 'rooms', cleanCode, 'players', playerId), newPlayer);
        return { playerId, playerName: uniqueName, success: true };
      } catch (e) {
        console.error('Failed to join live room:', e);
        return { playerId: '', success: false, error: 'Could not connect to the room. Please try again.' };
      }
    }

    const fallbackRoom = fallbackRooms.get(cleanCode);
    if (!fallbackRoom) {
      return { playerId: '', success: false, error: 'Room not found. Check the 5-character code and try again.' };
    }
    if (fallbackRoom.status === 'ended') {
      return { playerId: '', success: false, error: 'This party room has already ended.' };
    }

    let pMap = fallbackPlayers.get(cleanCode);
    if (!pMap) {
      pMap = new Map();
      fallbackPlayers.set(cleanCode, pMap);
    }
    if (pMap.size >= MAX_ROOM_PLAYERS) {
      return { playerId: '', success: false, error: `This room is full (max ${MAX_ROOM_PLAYERS} players).` };
    }
    const existingNames = Array.from(pMap.values()).map((p) => p.name);
    const uniqueName = dedupeDisplayName(playerName, existingNames);

    const newPlayer: MultiplayerPlayer = {
      id: playerId,
      name: uniqueName,
      isHost: false,
      isSpectator: false,
      avatarEmoji: options?.avatarEmoji || defaults.avatarEmoji,
      avatarColor: options?.avatarColor || defaults.avatarColor,
      score: 0,
      hasSubmitted: false,
      submittedRound: 0,
      lastSeen: Date.now(),
    };
    pMap.set(playerId, newPlayer);
    notifyFallbackPlayers(cleanCode);
    return { playerId, playerName: uniqueName, success: true };
  },

  subscribeToRoom(roomCode: string, callback: (room: MultiplayerRoom | null) => void): Unsubscribe {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      const roomRef = doc(db, 'rooms', cleanCode);
      return onSnapshot(
        roomRef,
        (snap) => {
          callback(snap.exists() ? (snap.data() as MultiplayerRoom) : null);
        },
        (err) => {
          console.warn('Room listener error:', err);
          callback(null);
        }
      );
    }

    if (!fallbackRoomListeners.has(cleanCode)) {
      fallbackRoomListeners.set(cleanCode, new Set());
    }
    fallbackRoomListeners.get(cleanCode)!.add(callback);
    const initial = fallbackRooms.get(cleanCode);
    callback(initial ? { ...initial } : null);

    return () => {
      fallbackRoomListeners.get(cleanCode)?.delete(callback);
    };
  },

  subscribeToPlayers(roomCode: string, callback: (players: MultiplayerPlayer[]) => void): Unsubscribe {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      const playersCol = collection(db, 'rooms', cleanCode, 'players');
      return onSnapshot(
        playersCol,
        (snap) => {
          const list: MultiplayerPlayer[] = [];
          snap.forEach((d) => list.push(d.data() as MultiplayerPlayer));
          callback(sortPlayersStable(list));
        },
        (err) => {
          console.warn('Players listener error:', err);
        }
      );
    }

    if (!fallbackPlayerListeners.has(cleanCode)) {
      fallbackPlayerListeners.set(cleanCode, new Set());
    }
    fallbackPlayerListeners.get(cleanCode)!.add(callback);
    callback(sortPlayersStable(Array.from(fallbackPlayers.get(cleanCode)?.values() || [])));

    return () => {
      fallbackPlayerListeners.get(cleanCode)?.delete(callback);
    };
  },

  subscribeToReactions(roomCode: string, callback: (reactions: RoomReaction[]) => void): Unsubscribe {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      const q = query(
        collection(db, 'rooms', cleanCode, 'reactions'),
        orderBy('createdAt', 'desc'),
        limit(20)
      );
      return onSnapshot(
        q,
        (snap) => {
          const cutoff = Date.now() - 8000;
          const list: RoomReaction[] = [];
          snap.forEach((d) => {
            const item = d.data() as RoomReaction;
            if (item.createdAt >= cutoff) list.push(item);
          });
          list.sort((a, b) => a.createdAt - b.createdAt);
          callback(list.slice(-12));
        },
        (err) => {
          console.warn('Reactions listener error:', err);
        }
      );
    }

    if (!fallbackReactionListeners.has(cleanCode)) {
      fallbackReactionListeners.set(cleanCode, new Set());
    }
    fallbackReactionListeners.get(cleanCode)!.add(callback);
    callback(fallbackReactions.get(cleanCode) || []);

    return () => {
      fallbackReactionListeners.get(cleanCode)?.delete(callback);
    };
  },

  async sendReaction(roomCode: string, emoji: string, senderName: string): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const id = generateId('rx');
    const reaction: RoomReaction = {
      id,
      emoji: emoji.slice(0, 8),
      senderName: senderName.trim().slice(0, 40) || 'Player',
      createdAt: Date.now(),
    };

    if (db) {
      await setDoc(doc(db, 'rooms', cleanCode, 'reactions', id), reaction);
      return;
    }

    const existing = fallbackReactions.get(cleanCode) || [];
    const next = [...existing.filter((r) => r.createdAt >= Date.now() - 8000), reaction].slice(-12);
    fallbackReactions.set(cleanCode, next);
    notifyFallbackReactions(cleanCode);
  },

  async updatePlayerProfile(
    roomCode: string,
    playerId: string,
    updates: { avatarEmoji?: string; avatarColor?: string; isSpectator?: boolean }
  ): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const payload = { ...updates, lastSeen: Date.now() };
    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode, 'players', playerId), payload);
      return;
    }
    const p = fallbackPlayers.get(cleanCode)?.get(playerId);
    if (p) {
      Object.assign(p, payload);
      notifyFallbackPlayers(cleanCode);
    }
  },

  async startRoomGame(
    roomCode: string,
    firstPrompt: PromptItem,
    timerSeconds = 30,
    turnPlayerId: string | null = null
  ): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const timerEndsAt = timerSeconds > 0 ? Date.now() + timerSeconds * 1000 : null;
    const updates: Partial<MultiplayerRoom> = {
      status: 'playing',
      currentGameId: firstPrompt.originGameId || firstPrompt.gameId,
      currentPrompt: firstPrompt,
      currentRound: 1,
      revealResults: false,
      todPhase: 'active',
      todChoice: null,
      turnPlayerId,
      lastOutcome: null,
      timerEndsAt,
      updatedAt: Date.now(),
    };

    await resetPlayersInRoom(cleanCode, false);
    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), updates);
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      Object.assign(room, updates);
      notifyFallbackRoom(cleanCode);
    }
  },

  async startTruthOrDareChoice(
    roomCode: string,
    roundNum: number,
    turnPlayerId: string | null = null,
    resetScores = false
  ): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    await resetPlayersInRoom(cleanCode, resetScores);

    const updates: Partial<MultiplayerRoom> = {
      status: 'playing',
      currentGameId: 'truth-or-dare',
      currentPrompt: null,
      currentRound: roundNum,
      revealResults: false,
      todPhase: 'choosing',
      todChoice: null,
      turnPlayerId,
      timerEndsAt: null,
      updatedAt: Date.now(),
      ...(resetScores ? { lastOutcome: null } : {}),
    };

    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), updates);
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      Object.assign(room, updates);
      notifyFallbackRoom(cleanCode);
    }
  },

  async activateTruthOrDarePrompt(
    roomCode: string,
    choice: 'truth' | 'dare' | 'double-dare',
    prompt: PromptItem,
    timerSeconds = 30
  ): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const timerEndsAt = timerSeconds > 0 ? Date.now() + timerSeconds * 1000 : null;
    await resetPlayersInRoom(cleanCode, false);

    const updates: Partial<MultiplayerRoom> = {
      status: 'playing',
      currentGameId: 'truth-or-dare',
      currentPrompt: prompt,
      todPhase: 'active',
      todChoice: choice,
      revealResults: false,
      timerEndsAt,
      updatedAt: Date.now(),
    };

    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), updates);
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      Object.assign(room, updates);
      notifyFallbackRoom(cleanCode);
    }
  },

  async submitVote(roomCode: string, playerId: string, vote: string | number, round?: number): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const payload: Record<string, unknown> = {
      currentVote: vote,
      hasSubmitted: true,
      lastSeen: Date.now(),
    };
    if (round !== undefined) payload.submittedRound = round;

    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode, 'players', playerId), payload);
      return;
    }
    const p = fallbackPlayers.get(cleanCode)?.get(playerId);
    if (p) {
      p.currentVote = vote;
      p.hasSubmitted = true;
      if (round !== undefined) p.submittedRound = round;
      p.lastSeen = Date.now();
      notifyFallbackPlayers(cleanCode);
    }
  },

  async submitAnswer(roomCode: string, playerId: string, answer: string, round?: number): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const cleanAnswer = answer.trim().slice(0, 400);
    const payload: Record<string, unknown> = {
      currentAnswer: cleanAnswer,
      hasSubmitted: true,
      lastSeen: Date.now(),
    };
    if (round !== undefined) payload.submittedRound = round;

    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode, 'players', playerId), payload);
      return;
    }
    const p = fallbackPlayers.get(cleanCode)?.get(playerId);
    if (p) {
      p.currentAnswer = cleanAnswer;
      p.hasSubmitted = true;
      if (round !== undefined) p.submittedRound = round;
      p.lastSeen = Date.now();
      notifyFallbackPlayers(cleanCode);
    }
  },

  async revealResults(roomCode: string, outcomeEvent?: RoomOutcomeEvent): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const updates: Partial<MultiplayerRoom> = {
      revealResults: true,
      timerEndsAt: null,
      updatedAt: Date.now(),
      ...(outcomeEvent ? { lastOutcome: outcomeEvent } : {}),
    };

    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), updates);
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      Object.assign(room, updates);
      notifyFallbackRoom(cleanCode);
    }
  },

  async recordOutcome(roomCode: string, targetId: string, delta: number, outcome: RoomOutcomeEvent): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      const batch = writeBatch(db);
      if (delta !== 0) {
        batch.update(doc(db, 'rooms', cleanCode, 'players', targetId), { score: increment(delta) });
      }
      batch.update(doc(db, 'rooms', cleanCode), { lastOutcome: outcome, updatedAt: Date.now() });
      await batch.commit();
      return;
    }
    const p = fallbackPlayers.get(cleanCode)?.get(targetId);
    if (p && delta !== 0) {
      p.score = Math.max(0, p.score + delta);
      notifyFallbackPlayers(cleanCode);
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      room.lastOutcome = outcome;
      room.updatedAt = Date.now();
      notifyFallbackRoom(cleanCode);
    }
  },

  async nextRound(
    roomCode: string,
    nextGameId: GameId,
    nextPrompt: PromptItem,
    nextRoundNum: number,
    timerSeconds = 30,
    turnPlayerId: string | null = null,
    resetScores = false
  ): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const timerEndsAt = timerSeconds > 0 ? Date.now() + timerSeconds * 1000 : null;
    await resetPlayersInRoom(cleanCode, resetScores);

    const updates: Partial<MultiplayerRoom> = {
      status: 'playing',
      currentGameId: nextGameId,
      currentPrompt: nextPrompt,
      currentRound: nextRoundNum,
      revealResults: false,
      todPhase: 'active',
      todChoice: null,
      turnPlayerId,
      timerEndsAt,
      updatedAt: Date.now(),
      ...(resetScores ? { lastOutcome: null } : {}),
    };

    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), updates);
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      Object.assign(room, updates);
      notifyFallbackRoom(cleanCode);
    }
  },

  async finishGame(roomCode: string): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const updates: Partial<MultiplayerRoom> = {
      status: 'finished',
      revealResults: false,
      todChoice: null,
      timerEndsAt: null,
      updatedAt: Date.now(),
    };
    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), updates);
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      Object.assign(room, updates);
      notifyFallbackRoom(cleanCode);
    }
  },

  async returnToLobby(roomCode: string): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    await resetPlayersInRoom(cleanCode, true);
    const updates: Partial<MultiplayerRoom> = {
      status: 'lobby',
      currentPrompt: null,
      currentRound: 1,
      revealResults: false,
      todPhase: 'choosing',
      todChoice: null,
      turnPlayerId: null,
      lastOutcome: null,
      timerEndsAt: null,
      updatedAt: Date.now(),
    };
    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), updates);
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      Object.assign(room, updates);
      notifyFallbackRoom(cleanCode);
    }
  },

  async closeRoom(roomCode: string): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    const updates: Partial<MultiplayerRoom> = {
      status: 'ended',
      timerEndsAt: null,
      updatedAt: Date.now(),
    };
    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), updates).catch(() => {});
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      Object.assign(room, updates);
      notifyFallbackRoom(cleanCode);
    }
  },

  async kickPlayer(roomCode: string, playerId: string): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      await deleteDoc(doc(db, 'rooms', cleanCode, 'players', playerId));
      return;
    }
    const pMap = fallbackPlayers.get(cleanCode);
    if (pMap) {
      pMap.delete(playerId);
      notifyFallbackPlayers(cleanCode);
    }
  },

  async leaveRoom(roomCode: string, playerId: string): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);

    if (db) {
      try {
        const playersSnap = await getDocs(collection(db, 'rooms', cleanCode, 'players'));
        const allPlayers = playersSnap.docs.map((d) => d.data() as MultiplayerPlayer);
        const departing = allPlayers.find((p) => p.id === playerId);
        const remaining = sortPlayersStable(allPlayers.filter((p) => p.id !== playerId));

        if (departing?.isHost) {
          if (remaining.length > 0) {
            const nextHost = remaining.find((p) => !p.isSpectator) || remaining[0];
            const batch = writeBatch(db);
            batch.update(doc(db, 'rooms', cleanCode, 'players', nextHost.id), { isHost: true });
            batch.update(doc(db, 'rooms', cleanCode), {
              hostId: nextHost.id,
              hostName: nextHost.name,
              updatedAt: Date.now(),
            });
            batch.delete(doc(db, 'rooms', cleanCode, 'players', playerId));
            await batch.commit();
          } else {
            await deleteDoc(doc(db, 'rooms', cleanCode, 'players', playerId)).catch(() => {});
            await updateDoc(doc(db, 'rooms', cleanCode), { status: 'ended', timerEndsAt: null, updatedAt: Date.now() }).catch(() => {});
          }
        } else {
          await deleteDoc(doc(db, 'rooms', cleanCode, 'players', playerId)).catch(() => {});
        }
      } catch (e) {
        console.warn('Error leaving room:', e);
      }
      this.clearSession();
      return;
    }

    const pMap = fallbackPlayers.get(cleanCode);
    const departing = pMap?.get(playerId);
    if (pMap) {
      pMap.delete(playerId);
      if (departing?.isHost) {
        const remaining = sortPlayersStable(Array.from(pMap.values()));
        const room = fallbackRooms.get(cleanCode);
        if (remaining.length > 0) {
          const nextHost = remaining.find((p) => !p.isSpectator) || remaining[0];
          nextHost.isHost = true;
          if (room) {
            room.hostId = nextHost.id;
            room.hostName = nextHost.name;
            notifyFallbackRoom(cleanCode);
          }
        } else if (room) {
          room.status = 'ended';
          notifyFallbackRoom(cleanCode);
        }
      }
      notifyFallbackPlayers(cleanCode);
    }
    this.clearSession();
  },

  async awardPoints(roomCode: string, playerId: string, points: number): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode, 'players', playerId), {
        score: increment(points),
      });
      return;
    }
    const p = fallbackPlayers.get(cleanCode)?.get(playerId);
    if (p) {
      p.score = Math.max(0, p.score + points);
      notifyFallbackPlayers(cleanCode);
    }
  },

  async updateRoomPlayMode(roomCode: string, playMode: PlayMode): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), { playMode, updatedAt: Date.now() });
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      room.playMode = playMode;
      room.updatedAt = Date.now();
      notifyFallbackRoom(cleanCode);
    }
  },

  async updateRoomAutoReveal(roomCode: string, autoReveal: boolean): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      await updateDoc(doc(db, 'rooms', cleanCode), { autoReveal, updatedAt: Date.now() });
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      room.autoReveal = autoReveal;
      room.updatedAt = Date.now();
      notifyFallbackRoom(cleanCode);
    }
  },

  async updateRoomConfig(roomCode: string, configUpdates: Partial<PartyModeConfig>): Promise<void> {
    const cleanCode = extractRoomCode(roomCode);
    if (db) {
      const snap = await getDoc(doc(db, 'rooms', cleanCode));
      if (snap.exists()) {
        const current = snap.data() as MultiplayerRoom;
        await updateDoc(doc(db, 'rooms', cleanCode), {
          config: { ...current.config, ...configUpdates },
          updatedAt: Date.now(),
        });
      }
      return;
    }
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      room.config = { ...room.config, ...configUpdates };
      room.updatedAt = Date.now();
      notifyFallbackRoom(cleanCode);
    }
  },
};
