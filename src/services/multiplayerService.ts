import { db } from '../config/firebase';
import {
  doc,
  collection,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  deleteDoc,
  increment,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { GameId, PartyModeConfig, PromptItem, PlayMode } from '../types/game';

export interface MultiplayerPlayer {
  id: string;
  name: string;
  isHost: boolean;
  score: number;
  currentVote?: string | number | null;
  currentAnswer?: string | null;
  hasSubmitted?: boolean;
  lastSeen: number;
}

export interface RoomReaction {
  id: string;
  emoji: string;
  senderName: string;
  createdAt: number;
}

export interface MultiplayerRoom {
  roomCode: string;
  hostId: string;
  hostName: string;
  status: 'lobby' | 'playing' | 'ended';
  playMode?: PlayMode;
  currentGameId: GameId;
  currentPrompt: PromptItem | null;
  currentRound: number;
  revealResults: boolean;
  todPhase?: 'choosing' | 'active';
  todChoice?: 'truth' | 'dare' | 'double-dare' | null;
  timerEndsAt?: number | null;
  config: PartyModeConfig;
  createdAt: number;
  updatedAt: number;
}

const ROOM_SESSION_KEY = 'jinxkiss_mp_session_v1';

// In-memory fallback state for tests and offline environments
const fallbackRooms = new Map<string, MultiplayerRoom>();
const fallbackPlayers = new Map<string, Map<string, MultiplayerPlayer>>();
const fallbackReactions = new Map<string, RoomReaction[]>();
const fallbackRoomListeners = new Map<string, Set<(room: MultiplayerRoom | null) => void>>();
const fallbackPlayerListeners = new Map<string, Set<(players: MultiplayerPlayer[]) => void>>();
const fallbackReactionListeners = new Map<string, Set<(reactions: RoomReaction[]) => void>>();

function notifyFallbackRoom(code: string) {
  const room = fallbackRooms.get(code) || null;
  fallbackRoomListeners.get(code)?.forEach((cb) => cb(room));
}

function notifyFallbackPlayers(code: string) {
  const map = fallbackPlayers.get(code);
  const list = map ? Array.from(map.values()) : [];
  fallbackPlayerListeners.get(code)?.forEach((cb) => cb(list));
}

function notifyFallbackReactions(code: string) {
  const list = fallbackReactions.get(code) || [];
  fallbackReactionListeners.get(code)?.forEach((cb) => cb(list));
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

export const multiplayerService = {
  saveSession(roomCode: string, playerId: string, playerName: string) {
    try {
      sessionStorage.setItem(ROOM_SESSION_KEY, JSON.stringify({ roomCode: roomCode.toUpperCase(), playerId, playerName }));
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
      if (expectedRoomCode && parsed.roomCode !== expectedRoomCode.toUpperCase()) return null;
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

  async createRoom(hostName: string, config: PartyModeConfig, playMode: PlayMode = 'in-person'): Promise<{ roomCode: string; playerId: string }> {
    const roomCode = generateRoomCode();
    const playerId = generateId('host');
    const cleanName = hostName.trim().slice(0, 40);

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
      timerEndsAt: null,
      config,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const hostPlayerData: MultiplayerPlayer = {
      id: playerId,
      name: cleanName,
      isHost: true,
      score: 0,
      lastSeen: Date.now(),
    };

    fallbackRooms.set(roomCode, roomData);
    const pMap = new Map<string, MultiplayerPlayer>();
    pMap.set(playerId, hostPlayerData);
    fallbackPlayers.set(roomCode, pMap);

    try {
      if (db) {
        const roomRef = doc(db, 'rooms', roomCode);
        await setDoc(roomRef, { ...roomData, serverCreatedAt: serverTimestamp() });
        const playerRef = doc(db, 'rooms', roomCode, 'players', playerId);
        await setDoc(playerRef, hostPlayerData);
      }
    } catch (e) {
      console.warn('Multiplayer room created in local fallback mode:', e);
    }

    notifyFallbackRoom(roomCode);
    notifyFallbackPlayers(roomCode);

    return { roomCode, playerId };
  },

  async joinRoom(roomCode: string, playerName: string): Promise<{ playerId: string; success: boolean; error?: string }> {
    const cleanCode = roomCode.trim().toUpperCase();
    const cleanName = playerName.trim().slice(0, 40);
    const playerId = generateId('guest');

    const newPlayer: MultiplayerPlayer = {
      id: playerId,
      name: cleanName,
      isHost: false,
      score: 0,
      lastSeen: Date.now(),
    };

    // Check Firestore first when available — never pollute fallback state for missing rooms
    try {
      if (db) {
        const roomRef = doc(db, 'rooms', cleanCode);
        const snap = await getDoc(roomRef);
        if (snap.exists()) {
          const data = snap.data() as MultiplayerRoom;
          if (data.status === 'ended') {
            return { playerId: '', success: false, error: 'This party room has already ended.' };
          }
          const playerRef = doc(db, 'rooms', cleanCode, 'players', playerId);
          await setDoc(playerRef, newPlayer);
          let pMap = fallbackPlayers.get(cleanCode);
          if (!pMap) {
            pMap = new Map();
            fallbackPlayers.set(cleanCode, pMap);
          }
          pMap.set(playerId, newPlayer);
          notifyFallbackPlayers(cleanCode);
          return { playerId, success: true };
        }
      }
    } catch {
      // Fall through to in-memory check for offline/tests
    }

    const fallbackRoom = fallbackRooms.get(cleanCode);
    if (fallbackRoom) {
      if (fallbackRoom.status === 'ended') {
        return { playerId: '', success: false, error: 'This party room has already ended.' };
      }
      let pMap = fallbackPlayers.get(cleanCode);
      if (!pMap) {
        pMap = new Map();
        fallbackPlayers.set(cleanCode, pMap);
      }
      pMap.set(playerId, newPlayer);
      notifyFallbackPlayers(cleanCode);
      return { playerId, success: true };
    }

    return { playerId: '', success: false, error: 'Room not found. Check the 5-character code and try again.' };
  },

  subscribeToRoom(roomCode: string, callback: (room: MultiplayerRoom | null) => void): Unsubscribe {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!fallbackRoomListeners.has(cleanCode)) {
      fallbackRoomListeners.set(cleanCode, new Set());
    }
    fallbackRoomListeners.get(cleanCode)!.add(callback);
    callback(fallbackRooms.get(cleanCode) || null);

    let firestoreUnsub: Unsubscribe = () => {};
    try {
      if (db) {
        const roomRef = doc(db, 'rooms', cleanCode);
        firestoreUnsub = onSnapshot(roomRef, (snap) => {
          if (snap.exists()) {
            callback(snap.data() as MultiplayerRoom);
          } else {
            callback(fallbackRooms.get(cleanCode) || null);
          }
        }, () => {
          callback(fallbackRooms.get(cleanCode) || null);
        });
      }
    } catch {
      // ignore
    }

    return () => {
      fallbackRoomListeners.get(cleanCode)?.delete(callback);
      firestoreUnsub();
    };
  },

  subscribeToPlayers(roomCode: string, callback: (players: MultiplayerPlayer[]) => void): Unsubscribe {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!fallbackPlayerListeners.has(cleanCode)) {
      fallbackPlayerListeners.set(cleanCode, new Set());
    }
    fallbackPlayerListeners.get(cleanCode)!.add(callback);
    callback(Array.from(fallbackPlayers.get(cleanCode)?.values() || []));

    let firestoreUnsub: Unsubscribe = () => {};
    try {
      if (db) {
        const playersCol = collection(db, 'rooms', cleanCode, 'players');
        firestoreUnsub = onSnapshot(playersCol, (snap) => {
          const list: MultiplayerPlayer[] = [];
          snap.forEach((d) => list.push(d.data() as MultiplayerPlayer));
          callback(list.length > 0 ? list : Array.from(fallbackPlayers.get(cleanCode)?.values() || []));
        }, () => {
          callback(Array.from(fallbackPlayers.get(cleanCode)?.values() || []));
        });
      }
    } catch {
      // ignore
    }

    return () => {
      fallbackPlayerListeners.get(cleanCode)?.delete(callback);
      firestoreUnsub();
    };
  },

  subscribeToReactions(roomCode: string, callback: (reactions: RoomReaction[]) => void): Unsubscribe {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!fallbackReactionListeners.has(cleanCode)) {
      fallbackReactionListeners.set(cleanCode, new Set());
    }
    fallbackReactionListeners.get(cleanCode)!.add(callback);
    callback(fallbackReactions.get(cleanCode) || []);

    let firestoreUnsub: Unsubscribe = () => {};
    try {
      if (db) {
        const col = collection(db, 'rooms', cleanCode, 'reactions');
        firestoreUnsub = onSnapshot(col, (snap) => {
          const cutoff = Date.now() - 8000;
          const list: RoomReaction[] = [];
          snap.forEach((d) => {
            const item = d.data() as RoomReaction;
            if (item.createdAt >= cutoff) list.push(item);
          });
          list.sort((a, b) => a.createdAt - b.createdAt);
          callback(list.slice(-15));
        }, () => {
          callback(fallbackReactions.get(cleanCode) || []);
        });
      }
    } catch {
      // ignore
    }

    return () => {
      fallbackReactionListeners.get(cleanCode)?.delete(callback);
      firestoreUnsub();
    };
  },

  async sendReaction(roomCode: string, emoji: string, senderName: string): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const id = generateId('rx');
    const reaction: RoomReaction = {
      id,
      emoji: emoji.slice(0, 8),
      senderName: senderName.trim().slice(0, 40) || 'Player',
      createdAt: Date.now(),
    };

    const existing = fallbackReactions.get(cleanCode) || [];
    const next = [...existing.filter((r) => r.createdAt >= Date.now() - 8000), reaction].slice(-15);
    fallbackReactions.set(cleanCode, next);
    notifyFallbackReactions(cleanCode);

    try {
      if (db) {
        await setDoc(doc(db, 'rooms', cleanCode, 'reactions', id), reaction);
      }
    } catch {
      // fallback
    }
  },

  async startRoomGame(roomCode: string, firstPrompt: PromptItem, timerSeconds = 30): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const timerEndsAt = timerSeconds > 0 ? Date.now() + timerSeconds * 1000 : null;
    const updates: Partial<MultiplayerRoom> = {
      status: 'playing',
      currentGameId: firstPrompt.originGameId || firstPrompt.gameId,
      currentPrompt: firstPrompt,
      currentRound: 1,
      revealResults: false,
      todPhase: 'active',
      todChoice: null,
      timerEndsAt,
      updatedAt: Date.now(),
    };

    if (fallbackRooms.has(cleanCode)) {
      Object.assign(fallbackRooms.get(cleanCode)!, updates);
      notifyFallbackRoom(cleanCode);
    }

    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode), updates);
      }
    } catch {
      // fallback
    }
  },

  async startTruthOrDareChoice(roomCode: string, roundNum: number): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const pMap = fallbackPlayers.get(cleanCode);
    if (pMap) {
      pMap.forEach((p) => {
        p.currentVote = null;
        p.currentAnswer = null;
        p.hasSubmitted = false;
      });
      notifyFallbackPlayers(cleanCode);
    }

    const updates: Partial<MultiplayerRoom> = {
      status: 'playing',
      currentGameId: 'truth-or-dare',
      currentPrompt: null,
      currentRound: roundNum,
      revealResults: false,
      todPhase: 'choosing',
      todChoice: null,
      timerEndsAt: null,
      updatedAt: Date.now(),
    };

    if (fallbackRooms.has(cleanCode)) {
      Object.assign(fallbackRooms.get(cleanCode)!, updates);
      notifyFallbackRoom(cleanCode);
    }

    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode), updates);
        if (pMap) {
          await Promise.all(
            Array.from(pMap.keys()).map((pid) =>
              updateDoc(doc(db, 'rooms', cleanCode, 'players', pid), {
                currentVote: null,
                currentAnswer: null,
                hasSubmitted: false,
              }).catch(() => {})
            )
          );
        }
      }
    } catch {
      // fallback
    }
  },

  async activateTruthOrDarePrompt(
    roomCode: string,
    choice: 'truth' | 'dare' | 'double-dare',
    prompt: PromptItem,
    timerSeconds = 30
  ): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const timerEndsAt = timerSeconds > 0 ? Date.now() + timerSeconds * 1000 : null;
    const pMap = fallbackPlayers.get(cleanCode);
    if (pMap) {
      pMap.forEach((p) => {
        p.currentVote = null;
        p.currentAnswer = null;
        p.hasSubmitted = false;
      });
      notifyFallbackPlayers(cleanCode);
    }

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

    if (fallbackRooms.has(cleanCode)) {
      Object.assign(fallbackRooms.get(cleanCode)!, updates);
      notifyFallbackRoom(cleanCode);
    }

    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode), updates);
        if (pMap) {
          await Promise.all(
            Array.from(pMap.keys()).map((pid) =>
              updateDoc(doc(db, 'rooms', cleanCode, 'players', pid), {
                currentVote: null,
                currentAnswer: null,
                hasSubmitted: false,
              }).catch(() => {})
            )
          );
        }
      }
    } catch {
      // fallback
    }
  },

  async submitVote(roomCode: string, playerId: string, vote: string | number): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const pMap = fallbackPlayers.get(cleanCode);
    if (pMap && pMap.has(playerId)) {
      const p = pMap.get(playerId)!;
      p.currentVote = vote;
      p.hasSubmitted = true;
      notifyFallbackPlayers(cleanCode);
    }

    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode, 'players', playerId), {
          currentVote: vote,
          hasSubmitted: true,
          lastSeen: Date.now(),
        });
      }
    } catch {
      // fallback
    }
  },

  async submitAnswer(roomCode: string, playerId: string, answer: string): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const cleanAnswer = answer.trim().slice(0, 400);
    const pMap = fallbackPlayers.get(cleanCode);
    if (pMap && pMap.has(playerId)) {
      const p = pMap.get(playerId)!;
      p.currentAnswer = cleanAnswer;
      p.hasSubmitted = true;
      notifyFallbackPlayers(cleanCode);
    }

    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode, 'players', playerId), {
          currentAnswer: cleanAnswer,
          hasSubmitted: true,
          lastSeen: Date.now(),
        });
      }
    } catch {
      // fallback
    }
  },

  async revealResults(roomCode: string): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    if (fallbackRooms.has(cleanCode)) {
      const room = fallbackRooms.get(cleanCode)!;
      room.revealResults = true;
      room.timerEndsAt = null;
      notifyFallbackRoom(cleanCode);
    }

    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode), { revealResults: true, timerEndsAt: null, updatedAt: Date.now() });
      }
    } catch {
      // fallback
    }
  },

  async nextRound(roomCode: string, nextGameId: GameId, nextPrompt: PromptItem, nextRoundNum: number, timerSeconds = 30): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const timerEndsAt = timerSeconds > 0 ? Date.now() + timerSeconds * 1000 : null;

    const pMap = fallbackPlayers.get(cleanCode);
    if (pMap) {
      pMap.forEach((p) => {
        p.currentVote = null;
        p.currentAnswer = null;
        p.hasSubmitted = false;
      });
      notifyFallbackPlayers(cleanCode);
    }

    if (fallbackRooms.has(cleanCode)) {
      const room = fallbackRooms.get(cleanCode)!;
      room.currentGameId = nextGameId;
      room.currentPrompt = nextPrompt;
      room.currentRound = nextRoundNum;
      room.revealResults = false;
      room.todPhase = 'active';
      room.todChoice = null;
      room.timerEndsAt = timerEndsAt;
      notifyFallbackRoom(cleanCode);
    }

    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode), {
          currentGameId: nextGameId,
          currentPrompt: nextPrompt,
          currentRound: nextRoundNum,
          revealResults: false,
          todPhase: 'active',
          todChoice: null,
          timerEndsAt,
          updatedAt: Date.now(),
        });
        if (pMap) {
          await Promise.all(
            Array.from(pMap.keys()).map((pid) =>
              updateDoc(doc(db, 'rooms', cleanCode, 'players', pid), {
                currentVote: null,
                currentAnswer: null,
                hasSubmitted: false,
              }).catch(() => {})
            )
          );
        }
      }
    } catch {
      // fallback
    }
  },

  async kickPlayer(roomCode: string, playerId: string): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const pMap = fallbackPlayers.get(cleanCode);
    if (pMap) {
      pMap.delete(playerId);
      notifyFallbackPlayers(cleanCode);
    }

    try {
      if (db) {
        await deleteDoc(doc(db, 'rooms', cleanCode, 'players', playerId));
      }
    } catch {
      // fallback
    }
  },

  async leaveRoom(roomCode: string, playerId: string): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const pMap = fallbackPlayers.get(cleanCode);
    const departing = pMap?.get(playerId);
    if (pMap) {
      pMap.delete(playerId);
      notifyFallbackPlayers(cleanCode);
    }

    // Transfer host automatically if another player remains
    if (departing?.isHost && pMap && pMap.size > 0) {
      const nextHost = Array.from(pMap.values())[0];
      nextHost.isHost = true;
      const room = fallbackRooms.get(cleanCode);
      if (room) {
        room.hostId = nextHost.id;
        room.hostName = nextHost.name;
        notifyFallbackRoom(cleanCode);
      }
      notifyFallbackPlayers(cleanCode);
      try {
        if (db) {
          await updateDoc(doc(db, 'rooms', cleanCode, 'players', nextHost.id), { isHost: true });
          await updateDoc(doc(db, 'rooms', cleanCode), { hostId: nextHost.id, hostName: nextHost.name, updatedAt: Date.now() });
        }
      } catch {
        // fallback
      }
    }

    try {
      if (db) {
        await deleteDoc(doc(db, 'rooms', cleanCode, 'players', playerId));
      }
    } catch {
      // fallback
    }
    this.clearSession();
  },

  async awardPoints(roomCode: string, playerId: string, points: number): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const pMap = fallbackPlayers.get(cleanCode);
    if (pMap && pMap.has(playerId)) {
      const p = pMap.get(playerId)!;
      p.score += points;
      notifyFallbackPlayers(cleanCode);
    }

    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode, 'players', playerId), {
          score: increment(points),
        });
      }
    } catch {
      // fallback
    }
  },

  async updateRoomPlayMode(roomCode: string, playMode: PlayMode): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    if (fallbackRooms.has(cleanCode)) {
      const room = fallbackRooms.get(cleanCode)!;
      room.playMode = playMode;
      room.updatedAt = Date.now();
      notifyFallbackRoom(cleanCode);
    }
    try {
      if (db) {
        await updateDoc(doc(db, 'rooms', cleanCode), { playMode, updatedAt: Date.now() });
      }
    } catch {
      // fallback
    }
  },

  async updateRoomConfig(roomCode: string, configUpdates: Partial<PartyModeConfig>): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    const room = fallbackRooms.get(cleanCode);
    if (room) {
      room.config = { ...room.config, ...configUpdates };
      room.updatedAt = Date.now();
      notifyFallbackRoom(cleanCode);
    }
    try {
      if (db) {
        const snap = await getDoc(doc(db, 'rooms', cleanCode));
        if (snap.exists()) {
          const current = snap.data() as MultiplayerRoom;
          await updateDoc(doc(db, 'rooms', cleanCode), {
            config: { ...current.config, ...configUpdates },
            updatedAt: Date.now(),
          });
        }
      }
    } catch {
      // fallback
    }
  },
};
