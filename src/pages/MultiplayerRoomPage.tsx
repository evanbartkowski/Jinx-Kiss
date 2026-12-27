import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  multiplayerService,
  MultiplayerRoom,
  MultiplayerPlayer,
  RoomReaction,
  ROOM_AVATAR_EMOJIS,
  ROOM_AVATAR_COLORS,
  extractRoomCode,
} from '../services/multiplayerService';
import { GameCategory, GameId, PartyModeConfig, PlayMode, PromptItem } from '../types/game';
import { GAMES_CONFIG, CATEGORY_LABELS } from '../data/gamesConfig';
import { getPartyPromptPool } from '../utils/partyPrompts';
import { partyRequiresAdultConfirmation, requiresAdultConfirmation } from '../utils/contentPolicy';
import { AgeConfirmationModal } from '../components/common/AgeConfirmationModal';
import { Modal } from '../components/common/Modal';
import { QRCodeImage } from '../components/common/QRCodeImage';
import { RoomAvatar, ROOM_AVATARS, RoomAvatarDef, getVibeBadgeClass } from '../components/multiplayer/RoomAvatar';
import { useGameSettings } from '../context/GameSettingsContext';
import { soundEffects } from '../utils/audio';
import { fireConfetti } from '../utils/confetti';
import { useToast } from '../context/ToastContext';
import { SITE_HOST } from '../config/site';
import {
  Users,
  Copy,
  QrCode,
  Play,
  ArrowRight,
  Check,
  X,
  Sparkles,
  Trophy,
  Crown,
  LogOut,
  Globe,
  Clock,
  Flag,
  ThumbsUp,
  ThumbsDown,
  HelpCircle,
  Plus,
  Tv,
  Smartphone,
  RotateCcw,
  Shuffle,
  Flame,
  Zap,
  AlertTriangle,
  SkipForward,
  CheckCircle2,
  Award,
} from 'lucide-react';
import { useLivePrompt } from '../hooks/useLivePrompt';
import { AdminPromptControls } from '../components/admin/AdminPromptControls';
import { formatPromptText } from '../utils/promptTemplates';

interface MultiplayerRoomPageProps {
  initialRoomCode?: string;
  onExit: () => void;
}

const ALL_GAME_IDS = Object.keys(GAMES_CONFIG) as GameId[];
const SELECTABLE_GAME_IDS: GameId[] = ALL_GAME_IDS.filter((id) => id !== 'chaos-mix');
const TOTAL_GAMES = ALL_GAME_IDS.length;
const ROOM_CATEGORIES: GameCategory[] = ['easy', 'medium', 'couples', 'spicy', 'extreme'];
const ROUND_OPTIONS: Array<number | 'endless'> = [10, 15, 20, 30, 'endless'];
const TIMER_OPTIONS = [0, 20, 30, 45, 60];
const REACTION_EMOJIS = ['🔥', '😱', '😂', '👏', '💀', '🐔'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getGameOptionSet(gameId: GameId): string[] | null {
  switch (gameId) {
    case 'hot-takes': return ['Agree', 'Disagree'];
    case 'red-flag-green-flag': return ['Red Flag', 'Green Flag', 'It Depends'];
    case 'never-have-i-ever': return ['I Have', 'Never'];
    case 'truth-or-sip': return ['Answered Truth', 'Took the Penalty'];
    case 'hot-seat': return ['Nailed It', 'Dodged It'];
    default: return null;
  }
}

export const MultiplayerRoomPage: React.FC<MultiplayerRoomPageProps> = ({
  initialRoomCode,
  onExit,
}) => {
  const { showToast } = useToast();
  const { playMode, setPlayMode, isAgeConfirmed, confirmAge, isNonAlcoholic } = useGameSettings();

  const savedSession = useMemo(
    () => multiplayerService.loadSession(initialRoomCode || undefined),
    [initialRoomCode]
  );

  const [roomCode, setRoomCode] = useState<string>(
    extractRoomCode(initialRoomCode || savedSession?.roomCode || '')
  );
  const [joinCodeInput, setJoinCodeInput] = useState<string>(
    extractRoomCode(initialRoomCode || '')
  );
  const [playerId, setPlayerId] = useState<string>(savedSession?.playerId || '');
  const [playerName, setPlayerName] = useState<string>(savedSession?.playerName || '');
  const [avatarIdx, setAvatarIdx] = useState<number>(() => Math.floor(Math.random() * ROOM_AVATAR_EMOJIS.length));
  const [showAvatarPicker, setShowAvatarPicker] = useState<boolean>(false);
  const [avatarVibeFilter, setAvatarVibeFilter] = useState<'all' | RoomAvatarDef['vibe']>('all');
  const [hostAsSpectator, setHostAsSpectator] = useState<boolean>(false);

  const [room, setRoom] = useState<MultiplayerRoom | null>(null);
  const [roomLoaded, setRoomLoaded] = useState<boolean>(false);
  const currentPrompt = useLivePrompt(room?.currentPrompt);
  const [players, setPlayers] = useState<MultiplayerPlayer[]>([]);
  const [reactions, setReactions] = useState<RoomReaction[]>([]);

  const [isSubmittingJoin, setIsSubmittingJoin] = useState<boolean>(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState<boolean>(false);
  const [entryError, setEntryError] = useState<string>('');
  const [pendingAdultCat, setPendingAdultCat] = useState<GameCategory | null>(null);

  const [showQRModal, setShowQRModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [guestAnswer, setGuestAnswer] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [actionBusy, setActionBusy] = useState<boolean>(false);

  const seenPromptIdsRef = useRef<Set<string>>(new Set());
  const hasSeenSelfRef = useRef<boolean>(false);
  const lastOutcomeSeqRef = useRef<number | null>(null);
  const autoActionKeyRef = useRef<string>('');
  const timerExpiredKeyRef = useRef<string>('');
  const prevStatusRef = useRef<string>('');

  const myPlayer = players.find((p) => p.id === playerId);
  const isHost = !!(room && room.hostId === playerId) || !!myPlayer?.isHost;
  const activePlayers = useMemo(
    () => players.filter((p) => !p.isSpectator),
    [players]
  );

  // Resolve whose turn it is for spotlight games (Truth or Dare, Hot Seat, Dare Roulette)
  const turnPlayer = useMemo(() => {
    if (activePlayers.length === 0) return null;
    if (room?.turnPlayerId) {
      const found = activePlayers.find((p) => p.id === room.turnPlayerId);
      if (found) return found;
    }
    const idx = Math.max(0, (room?.currentRound || 1) - 1) % activePlayers.length;
    return activePlayers[idx] || activePlayers[0];
  }, [activePlayers, room?.turnPlayerId, room?.currentRound]);

  const activeGameId: GameId = currentPrompt?.originGameId || room?.currentGameId || 'truth-or-dare';
  const activeMetadata = GAMES_CONFIG[activeGameId] || GAMES_CONFIG['truth-or-dare'];

  const isPlayerSubmitted = (p: MultiplayerPlayer): boolean => {
    if (!room) return false;
    if (p.submittedRound && p.submittedRound === room.currentRound && p.hasSubmitted) return true;
    return !!p.hasSubmitted && (!p.submittedRound || p.submittedRound === room.currentRound);
  };

  const hasVotedThisRound = myPlayer ? isPlayerSubmitted(myPlayer) : false;

  const submittedActivePlayers = useMemo(
    () => activePlayers.filter(isPlayerSubmitted),
    [activePlayers, room?.currentRound]
  );

  const selectedAvatarEmoji = ROOM_AVATAR_EMOJIS[avatarIdx % ROOM_AVATAR_EMOJIS.length];
  const selectedAvatarColor = ROOM_AVATAR_COLORS[avatarIdx % ROOM_AVATAR_COLORS.length];

  // Prefill room code when navigating via invite link (#/room/ABCDE)
  useEffect(() => {
    const clean = extractRoomCode(initialRoomCode || '');
    if (clean && !playerId) {
      setJoinCodeInput(clean);
      setRoomCode(clean);
    }
  }, [initialRoomCode, playerId]);

  // Sync playMode from room state
  useEffect(() => {
    if (room?.playMode && room.playMode !== playMode) {
      setPlayMode(room.playMode);
    }
  }, [room?.playMode, playMode, setPlayMode]);

  // Real-time room, players, and reactions subscriptions
  useEffect(() => {
    if (!roomCode || !playerId) return;
    setRoomLoaded(false);
    hasSeenSelfRef.current = false;
    lastOutcomeSeqRef.current = null;

    const unsubRoom = multiplayerService.subscribeToRoom(roomCode, (updatedRoom) => {
      setRoomLoaded(true);
      setRoom((prev) => {
        if (updatedRoom && prev && updatedRoom.currentRound !== prev.currentRound) {
          setGuestAnswer('');
        }
        return updatedRoom;
      });
    });

    const unsubPlayers = multiplayerService.subscribeToPlayers(roomCode, (updatedPlayers) => {
      setPlayers(updatedPlayers);
      const me = updatedPlayers.find((p) => p.id === playerId);
      if (me) {
        hasSeenSelfRef.current = true;
      } else if (hasSeenSelfRef.current) {
        showToast('You were removed from the room.', 'info');
        multiplayerService.clearSession();
        setRoomCode('');
        setPlayerId('');
        setRoom(null);
      }
    });

    const unsubReactions = multiplayerService.subscribeToReactions(roomCode, setReactions);

    return () => {
      unsubRoom();
      unsubPlayers();
      unsubReactions();
    };
  }, [roomCode, playerId, showToast]);

  // Sync outcome SFX & celebratory confetti across all connected screens
  useEffect(() => {
    if (!room) return;
    if (room.status === 'finished' && prevStatusRef.current !== 'finished') {
      soundEffects.playCelebration();
      fireConfetti({ particleCount: 90, spread: 80, origin: { y: 0.55 }, colors: ['#FF4DA6', '#A855F7', '#F59E0B', '#06B6D4'] });
    }
    prevStatusRef.current = room.status;

    const outcome = room.lastOutcome;
    if (!outcome) return;
    if (lastOutcomeSeqRef.current === null) {
      // Seed without replaying historical sound on refresh/join
      lastOutcomeSeqRef.current = outcome.seq;
      return;
    }
    if (outcome.seq === lastOutcomeSeqRef.current) return;
    lastOutcomeSeqRef.current = outcome.seq;

    if (outcome.type === 'chicken') {
      soundEffects.playChickenOut();
      showToast(`${outcome.playerName} chickened out!`, 'info');
    } else if (outcome.type === 'done') {
      soundEffects.playSuccess();
      if (outcome.delta > 0) {
        showToast(`${outcome.playerName} nailed it (+${outcome.delta} pts)!`, 'success');
      }
    } else if (outcome.type === 'reveal') {
      soundEffects.playVoteReveal();
      fireConfetti({ particleCount: 40, spread: 65, origin: { y: 0.6 }, colors: ['#FF4DA6', '#A855F7', '#06B6D4'] });
    } else if (outcome.type === 'round-win') {
      soundEffects.playSuccess();
      showToast(`${outcome.playerName} won +${outcome.delta} pts!`, 'success');
    }
  }, [room?.lastOutcome, room?.status, showToast]);

  // Clear invalid/ended room session cleanly
  useEffect(() => {
    if (roomLoaded && playerId && !room) {
      multiplayerService.clearSession();
    }
    if (room?.status === 'ended') {
      multiplayerService.clearSession();
    }
  }, [roomLoaded, room, playerId]);

  // Live synced countdown timer
  useEffect(() => {
    if (!room?.timerEndsAt || room.revealResults || room.status !== 'playing') {
      setSecondsLeft(null);
      return;
    }
    let lastTickSec = -1;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((room.timerEndsAt! - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining > 0 && remaining <= 5 && remaining !== lastTickSec) {
        lastTickSec = remaining;
        soundEffects.playTick();
      }
    };
    tick();
    const id = window.setInterval(tick, 300);
    return () => window.clearInterval(id);
  }, [room?.timerEndsAt, room?.revealResults, room?.status]);

  const pickFreshPrompt = (
    gameId: GameId,
    cfg: PartyModeConfig,
    mode: PlayMode,
    todType?: 'truth' | 'dare'
  ): PromptItem | null => {
    let pool = getPartyPromptPool(gameId, { ...cfg, playMode: mode });
    if (gameId === 'truth-or-dare' && todType) {
      const typed = pool.filter((p) => p.type === todType);
      if (typed.length > 0) pool = typed;
    }
    if (pool.length === 0) return null;
    const unseen = pool.filter((p) => !seenPromptIdsRef.current.has(p.id));
    const source = unseen.length > 0 ? unseen : pool;
    if (unseen.length === 0) {
      pool.forEach((p) => seenPromptIdsRef.current.delete(p.id));
    }
    const chosen = source[Math.floor(Math.random() * source.length)];
    if (chosen) seenPromptIdsRef.current.add(chosen.id);
    return chosen || null;
  };

  const getNextTurnPlayerId = (roundNumber: number): string | null => {
    if (activePlayers.length === 0) return null;
    return activePlayers[(Math.max(1, roundNumber) - 1) % activePlayers.length].id;
  };

  const nextSeq = () => (room?.lastOutcome?.seq || 0) + 1;

  const handleActivateTodChoice = async (overrideChoice?: 'truth' | 'dare' | 'double-dare') => {
    if (!isHost || !room || actionBusy) return;
    setActionBusy(true);
    try {
      const currentMode = room.playMode || playMode || 'in-person';
      let chosen: 'truth' | 'dare' | 'double-dare';
      if (overrideChoice) {
        chosen = overrideChoice;
      } else {
        const tally: Record<'truth' | 'dare' | 'double-dare', number> = { truth: 0, dare: 0, 'double-dare': 0 };
        activePlayers.forEach((p) => {
          if (p.currentVote === 'Truth') tally.truth += 1;
          else if (p.currentVote === 'Dare') tally.dare += 1;
          else if (p.currentVote === 'Double Dare') tally['double-dare'] += 1;
        });
        const maxVotes = Math.max(tally.truth, tally.dare, tally['double-dare']);
        const winners = (Object.keys(tally) as ('truth' | 'dare' | 'double-dare')[]).filter((k) => tally[k] === maxVotes);
        chosen = winners[Math.floor(Math.random() * winners.length)] || 'dare';
      }
      const targetType = chosen === 'truth' ? 'truth' : 'dare';
      const prompt = pickFreshPrompt('truth-or-dare', room.config, currentMode, targetType);
      if (!prompt) {
        showToast('No Truth or Dare cards match the room categories.', 'error');
        return;
      }
      soundEffects.playCardFlip();
      await multiplayerService.activateTruthOrDarePrompt(roomCode, chosen, prompt, room.config.timerSeconds || 0);
    } finally {
      setActionBusy(false);
    }
  };

  const handleReveal = async () => {
    if (!isHost || !room || room.revealResults || actionBusy) return;
    setActionBusy(true);
    try {
      await multiplayerService.revealResults(roomCode, {
        type: 'reveal',
        playerName: room.hostName,
        delta: 0,
        seq: nextSeq(),
      });
    } finally {
      setActionBusy(false);
    }
  };

  // Jackbox Auto-Reveal when every active player has locked in!
  useEffect(() => {
    if (!isHost || !room || room.status !== 'playing' || room.revealResults) return;
    if (room.autoReveal === false || activePlayers.length === 0) return;

    const isTodChoosing = activeGameId === 'truth-or-dare' && room.todPhase === 'choosing';
    const isTodActive = activeGameId === 'truth-or-dare' && room.todPhase !== 'choosing';
    if (isTodActive || activeGameId === 'dare-roulette') return;

    const everyoneIn = submittedActivePlayers.length >= activePlayers.length;
    if (!everyoneIn) return;

    const key = `${room.currentRound}:${room.todPhase || 'active'}:all`;
    if (autoActionKeyRef.current === key) return;
    autoActionKeyRef.current = key;

    const id = window.setTimeout(() => {
      if (isTodChoosing) {
        void handleActivateTodChoice();
      } else {
        void handleReveal();
      }
    }, 750);
    return () => window.clearTimeout(id);
  }, [isHost, room, activeGameId, activePlayers.length, submittedActivePlayers.length]);

  // Timer Expiration Auto-Reveal / Auto-Draw (Host only)
  useEffect(() => {
    if (!isHost || !room || room.status !== 'playing' || room.revealResults) return;
    if (secondsLeft !== 0 || !room.timerEndsAt) return;

    const key = `${room.currentRound}:${room.todPhase || 'active'}:timeout`;
    if (timerExpiredKeyRef.current === key) return;
    timerExpiredKeyRef.current = key;

    soundEffects.playBuzzer();
    if (activeGameId === 'truth-or-dare' && room.todPhase === 'choosing') {
      void handleActivateTodChoice();
    } else if (!(activeGameId === 'truth-or-dare' && room.todPhase === 'active')) {
      void handleReveal();
    }
  }, [isHost, room, secondsLeft, activeGameId]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = playerName.trim();
    if (!cleanName || isCreatingRoom) return;
    setEntryError('');
    setIsCreatingRoom(true);
    soundEffects.playClick();

    const defaultConfig: PartyModeConfig = {
      playMode,
      playerNames: [cleanName],
      selectedGames: ['truth-or-dare'],
      categories: ['easy', 'medium'],
      roundCount: 15,
      enableChaosWheel: false,
      enableMysteryCards: false,
      enableScoring: true,
      timerSeconds: 30,
      contentBoundary: 'clean',
    };

    try {
      const res = await multiplayerService.createRoom(cleanName, defaultConfig, playMode, {
        isSpectator: hostAsSpectator,
        avatarEmoji: selectedAvatarEmoji,
        avatarColor: selectedAvatarColor,
      });
      multiplayerService.saveSession(res.roomCode, res.playerId, cleanName);
      setRoomCode(res.roomCode);
      setPlayerId(res.playerId);
      seenPromptIdsRef.current = new Set();
      window.location.hash = `#/room/${res.roomCode}`;
      showToast(`Room created! Code: ${res.roomCode}`, 'success');
    } catch {
      const msg = 'Could not create live room. Check your internet connection and try again.';
      setEntryError(msg);
      showToast(msg, 'error');
    } finally {
      setIsCreatingRoom(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = extractRoomCode(joinCodeInput);
    const cleanName = playerName.trim();
    if (cleanCode.length < 5) {
      setEntryError('Enter a valid 5-character room code (or paste the invite link).');
      return;
    }
    if (!cleanName || isSubmittingJoin) return;

    setEntryError('');
    setIsSubmittingJoin(true);
    soundEffects.playClick();

    try {
      const res = await multiplayerService.joinRoom(cleanCode, cleanName, {
        avatarEmoji: selectedAvatarEmoji,
        avatarColor: selectedAvatarColor,
      });
      if (res.success) {
        const finalName = res.playerName || cleanName;
        multiplayerService.saveSession(cleanCode, res.playerId, finalName);
        setPlayerName(finalName);
        setRoomCode(cleanCode);
        setPlayerId(res.playerId);
        window.location.hash = `#/room/${cleanCode}`;
        showToast('Joined party room!', 'success');
      } else {
        setEntryError(res.error || 'Failed to join room.');
        showToast(res.error || 'Failed to join room', 'error');
      }
    } finally {
      setIsSubmittingJoin(false);
    }
  };

  const handleLeave = async () => {
    soundEffects.playClick();
    if (roomCode && playerId) {
      await multiplayerService.leaveRoom(roomCode, playerId);
    }
    multiplayerService.clearSession();
    setRoomCode('');
    setPlayerId('');
    setRoom(null);
    onExit();
  };

  const handleSelectAvatar = async (idx: number) => {
    soundEffects.playClick();
    setAvatarIdx(idx);
    setShowAvatarPicker(false);
    if (roomCode && playerId && room?.status === 'lobby') {
      await multiplayerService.updatePlayerProfile(roomCode, playerId, {
        avatarEmoji: ROOM_AVATAR_EMOJIS[idx],
        avatarColor: ROOM_AVATAR_COLORS[idx % ROOM_AVATAR_COLORS.length],
      });
    }
  };

  const renderAvatarPickerModal = () => {
    const filtered = avatarVibeFilter === 'all'
      ? ROOM_AVATARS
      : ROOM_AVATARS.filter((a) => a.vibe === avatarVibeFilter);
    const vibes: Array<'all' | RoomAvatarDef['vibe']> = ['all', 'seductive', 'funny', 'chaotic', 'unique'];
    return (
      <Modal
        isOpen={showAvatarPicker}
        onClose={() => setShowAvatarPicker(false)}
        title="Choose Your Avatar"
        maxWidthClass="max-w-lg"
        borderClass="border-brand-pink/40"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {vibes.map((vibe) => (
              <button
                key={vibe}
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setAvatarVibeFilter(vibe);
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  avatarVibeFilter === vibe
                    ? 'bg-brand-pink/25 border-brand-pink text-white'
                    : 'bg-zinc-900 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {vibe}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[55vh] overflow-y-auto pr-1">
            {filtered.map((item) => {
              const idx = ROOM_AVATARS.findIndex((a) => a.id === item.id);
              const isSelected = avatarIdx % ROOM_AVATARS.length === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleSelectAvatar(idx)}
                  className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition-all cursor-pointer hover:scale-[1.03] active:scale-95 ${
                    isSelected
                      ? 'bg-brand-pink/20 border-brand-pink shadow-neon-pink/30'
                      : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                  }`}
                >
                  <RoomAvatar avatar={item.emoji} color={item.ring} size="lg" />
                  <span className="text-[11px] font-extrabold text-white leading-tight text-center">{item.label}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${getVibeBadgeClass(item.vibe)}`}>
                    {item.vibe}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Modal>
    );
  };

  const handleToggleHostSpectator = async () => {
    if (!isHost || !roomCode || !playerId || !myPlayer) return;
    soundEffects.playClick();
    await multiplayerService.updatePlayerProfile(roomCode, playerId, {
      isSpectator: !myPlayer.isSpectator,
    });
  };

  const roomUrl = typeof window !== 'undefined' ? `${window.location.origin}/#/room/${roomCode}` : '';

  const handleCopyLink = () => {
    soundEffects.playClick();
    navigator.clipboard.writeText(roomUrl).then(() => {
      setIsCopied(true);
      showToast('Invite link copied!', 'success');
      setTimeout(() => setIsCopied(false), 2500);
    }).catch(() => {
      showToast(`Share this code manually: ${roomCode}`, 'info');
    });
  };

  const handleToggleRoomPlayMode = async (newMode: PlayMode) => {
    if (!isHost || !roomCode) return;
    soundEffects.playClick();
    await multiplayerService.updateRoomPlayMode(roomCode, newMode);
    setPlayMode(newMode);
    showToast(`Switched room to ${newMode === 'online' ? 'Online' : 'In Person'}!`, 'info');
  };

  const applyCategoryToggle = async (cat: GameCategory) => {
    if (!isHost || !room) return;
    soundEffects.playClick();
    const current = room.config.categories || ['easy', 'medium'];
    const exists = current.includes(cat);
    if (exists && current.length <= 1) return;
    const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
    const boundary = next.some(requiresAdultConfirmation) ? 'all' : 'clean';
    await multiplayerService.updateRoomConfig(roomCode, { categories: next, contentBoundary: boundary });
  };

  const handleToggleRoomCategory = (cat: GameCategory) => {
    if (!isHost || !room) return;
    const selected = room.config.categories?.includes(cat);
    if (!selected && requiresAdultConfirmation(cat) && !isAgeConfirmed) {
      setPendingAdultCat(cat);
      return;
    }
    void applyCategoryToggle(cat);
  };

  const handleToggleRoomGame = async (gameId: GameId) => {
    if (!isHost || !room) return;
    soundEffects.playClick();
    const current: GameId[] = (room.config.selectedGames || ['truth-or-dare' as GameId]).filter((g) => g !== 'chaos-mix');
    const exists = current.includes(gameId);
    if (exists && current.length <= 1) return;
    const next = exists ? current.filter((g) => g !== gameId) : [...current, gameId];
    await multiplayerService.updateRoomConfig(roomCode, { selectedGames: next });
  };

  const handleSetGamePreset = async (games: GameId[]) => {
    if (!isHost || !room) return;
    soundEffects.playClick();
    await multiplayerService.updateRoomConfig(roomCode, { selectedGames: games });
  };

  const startRoundWithMode = async (roundNumber: number, resetScores = false) => {
    if (!room) return;
    const currentMode = room.playMode || playMode || 'in-person';
    const poolGames = (room.config.selectedGames || ['truth-or-dare' as GameId]).filter((g) => g !== 'chaos-mix');
    const games = poolGames.length > 0 ? poolGames : ['truth-or-dare' as GameId];
    const chosenGame = roundNumber === 1 && games.length === 1
      ? games[0]
      : games[Math.floor(Math.random() * games.length)] || 'truth-or-dare';
    const nextTurnId = getNextTurnPlayerId(roundNumber);

    autoActionKeyRef.current = '';
    timerExpiredKeyRef.current = '';

    if (chosenGame === 'truth-or-dare') {
      await multiplayerService.startTruthOrDareChoice(roomCode, roundNumber, nextTurnId, resetScores);
      return;
    }
    const prompt = pickFreshPrompt(chosenGame, room.config, currentMode);
    if (!prompt) {
      showToast('No cards match the selected games & categories.', 'error');
      return;
    }
    if (roundNumber === 1 && !resetScores) {
      await multiplayerService.startRoomGame(roomCode, prompt, room.config.timerSeconds || 0, nextTurnId);
    } else {
      await multiplayerService.nextRound(roomCode, chosenGame, prompt, roundNumber, room.config.timerSeconds || 0, nextTurnId, resetScores);
    }
  };

  const handleStartGame = async () => {
    if (!isHost || !room || activePlayers.length < 1 || actionBusy) return;
    setActionBusy(true);
    try {
      soundEffects.playGameStart();
      seenPromptIdsRef.current = new Set();
      await startRoundWithMode(1, false);
    } finally {
      setActionBusy(false);
    }
  };

  const handleNextRound = async () => {
    if (!isHost || !room || actionBusy) return;
    setActionBusy(true);
    try {
      soundEffects.playClick();
      if (room.config.roundCount !== 'endless' && room.currentRound >= room.config.roundCount) {
        await multiplayerService.finishGame(roomCode);
        return;
      }
      await startRoundWithMode(room.currentRound + 1, false);
    } finally {
      setActionBusy(false);
    }
  };

  const handleSkipPrompt = async () => {
    if (!isHost || !room || actionBusy) return;
    setActionBusy(true);
    try {
      soundEffects.playCardFlip();
      const currentMode = room.playMode || playMode || 'in-person';
      const todType = activeGameId === 'truth-or-dare'
        ? (room.todChoice === 'truth' ? 'truth' : 'dare')
        : undefined;
      const replacement = pickFreshPrompt(activeGameId, room.config, currentMode, todType);
      if (!replacement) {
        showToast('No alternate card available in this category.', 'info');
        return;
      }
      if (activeGameId === 'truth-or-dare') {
        await multiplayerService.activateTruthOrDarePrompt(
          roomCode,
          room.todChoice || 'dare',
          replacement,
          room.config.timerSeconds || 0
        );
      } else {
        await multiplayerService.nextRound(
          roomCode,
          activeGameId,
          replacement,
          room.currentRound,
          room.config.timerSeconds || 0,
          turnPlayer?.id || null
        );
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handlePlayAgain = async () => {
    if (!isHost || !room || actionBusy) return;
    setActionBusy(true);
    try {
      soundEffects.playGameStart();
      seenPromptIdsRef.current = new Set();
      await startRoundWithMode(1, true);
    } finally {
      setActionBusy(false);
    }
  };

  const handleReturnToLobby = async () => {
    if (!isHost || actionBusy) return;
    setActionBusy(true);
    try {
      soundEffects.playClick();
      await multiplayerService.returnToLobby(roomCode);
    } finally {
      setActionBusy(false);
    }
  };

  const handleEndGame = async () => {
    if (!isHost || actionBusy) return;
    setActionBusy(true);
    try {
      await multiplayerService.finishGame(roomCode);
    } finally {
      setActionBusy(false);
    }
  };

  const handleCloseRoom = async () => {
    if (isHost && roomCode) {
      await multiplayerService.closeRoom(roomCode);
    }
    await handleLeave();
  };

  const handleRecordOutcome = async (target: MultiplayerPlayer, type: 'done' | 'chicken', delta: number) => {
    if (!isHost || !room || actionBusy) return;
    setActionBusy(true);
    try {
      await multiplayerService.recordOutcome(roomCode, target.id, delta, {
        type,
        playerName: target.name,
        delta,
        seq: nextSeq(),
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleAwardBonus = async (target: MultiplayerPlayer, points = 10) => {
    if (!isHost || !room) return;
    soundEffects.playSuccess();
    await multiplayerService.recordOutcome(roomCode, target.id, points, {
      type: 'round-win',
      playerName: target.name,
      delta: points,
      seq: nextSeq(),
    });
  };

  const handleGuestVote = async (voteValue: string | number) => {
    if (!room) return;
    soundEffects.playVoteSubmit();
    await multiplayerService.submitVote(roomCode, playerId, voteValue, room.currentRound);
    showToast('Locked in!', 'success');
  };

  const handleGuestAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !guestAnswer.trim()) return;
    soundEffects.playVoteSubmit();
    await multiplayerService.submitAnswer(roomCode, playerId, guestAnswer.trim(), room.currentRound);
    showToast('Confession submitted secretly!', 'success');
  };

  const handleReaction = async (emoji: string) => {
    soundEffects.playClick();
    await multiplayerService.sendReaction(roomCode, emoji, playerName || myPlayer?.name || 'Player');
  };

  const handleKick = async (targetId: string) => {
    if (!isHost) return;
    soundEffects.playClick();
    await multiplayerService.kickPlayer(roomCode, targetId);
    showToast('Player removed', 'info');
  };

  // Age gate for guests joining or hosts toggling 18+ rooms
  if (
    room &&
    !isAgeConfirmed &&
    (partyRequiresAdultConfirmation(room.config) ||
      (room.currentPrompt && requiresAdultConfirmation(room.currentPrompt.category)))
  ) {
    return <AgeConfirmationModal isOpen onConfirm={confirmAge} onCancel={handleLeave} />;
  }

  // -------------------- 1. CREATE / JOIN ENTRY SCREEN --------------------
  if (!roomCode || !playerId) {
    return (
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col justify-between animate-fade-in">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-pink/15 border border-brand-pink/40 text-pink-200 text-xs font-bold uppercase tracking-wider mb-3">
            <Tv className="w-3.5 h-3.5" />
            <span>Jackbox-Style Live Rooms</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black uppercase text-white tracking-tight mb-3">
            Live Party <span className="text-brand-gradient">Rooms</span>
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed">
            Put the room on a TV, laptop, or stream while everyone locks in secret votes, dares, and anonymous confessions from their own phones.
          </p>
        </div>

        {/* Shared Avatar Picker */}
        <div className="flex flex-col items-center gap-2 mb-6">
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setShowAvatarPicker(true);
            }}
            className="group flex items-center gap-3 px-4 py-2 rounded-full bg-white/[0.04] border border-white/15 hover:border-brand-pink/60 transition-all cursor-pointer"
          >
            <RoomAvatar
              avatar={selectedAvatarEmoji}
              color={selectedAvatarColor}
              size="md"
              className="transition-transform group-hover:scale-110"
            />
            <span className="text-left">
              <span className="text-xs font-extrabold text-white block leading-tight">
                {ROOM_AVATARS[avatarIdx % ROOM_AVATARS.length]?.label || 'Choose Avatar'}
              </span>
              <span className="text-[11px] font-semibold text-zinc-400">Tap to choose avatar</span>
            </span>
          </button>
        </div>

        {renderAvatarPickerModal()}

        {entryError && (
          <div role="alert" className="max-w-xl mx-auto mb-5 w-full px-4 py-3 rounded-2xl bg-rose-950/70 border border-rose-500/50 text-rose-100 text-xs sm:text-sm font-semibold text-center">
            {entryError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto w-full mb-8">
          {/* Host */}
          <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-brand-pink/40 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-brand-pink/20 border border-brand-pink/40 flex items-center justify-center text-brand-pink mb-5">
                <Crown className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-extrabold uppercase text-white mb-2">Host a Room</h2>
              <p className="text-xs sm:text-sm text-zinc-300 mb-5">
                Pick games, difficulties, and timer. Votes auto-reveal once everyone locks in.
              </p>
              <ul className="space-y-2 mb-6 text-xs text-zinc-200">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" />TV / Big-Screen mode OR play as host</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" />All {TOTAL_GAMES} games with auto-reveal &amp; podium</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" />Live scannable QR code &amp; synced reactions</li>
              </ul>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 block mb-1.5">Your Host Name</span>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="e.g. Alex"
                  maxLength={32}
                  required
                  className="w-full bg-black/60 border border-white/15 rounded-2xl px-4 py-3.5 text-sm text-white placeholder-zinc-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    setHostAsSpectator(false);
                  }}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    !hostAsSpectator
                      ? 'bg-brand-pink/25 border-brand-pink text-white'
                      : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>I&apos;m Playing</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    setHostAsSpectator(true);
                  }}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    hostAsSpectator
                      ? 'bg-purple-500/25 border-purple-400 text-purple-100'
                      : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>TV Host Only</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isCreatingRoom}
                className="w-full py-3.5 rounded-2xl bg-brand-pink hover:bg-pink-500 disabled:opacity-60 text-white font-extrabold text-sm shadow-neon-pink flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
              >
                <span>{isCreatingRoom ? 'Creating Room…' : 'Create Room'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Join */}
          <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-white/15 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 mb-5">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-extrabold uppercase text-white mb-2">Join a Room</h2>
              <p className="text-xs sm:text-sm text-zinc-300 mb-5">
                Enter the 5-character room code (or paste the invite link) from the host screen.
              </p>
              <ul className="space-y-2 mb-6 text-xs text-zinc-200">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-300 shrink-0" />Secret phone voting &amp; anonymous confessions</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-300 shrink-0" />No account or app download required</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-300 shrink-0" />Auto-reconnects if your phone reloads</li>
              </ul>
            </div>

            <form onSubmit={handleJoinRoom} className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 block mb-1.5">5-Character Room Code</span>
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(extractRoomCode(e.target.value))}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text');
                    const parsed = extractRoomCode(pasted);
                    if (parsed) {
                      e.preventDefault();
                      setJoinCodeInput(parsed);
                    }
                  }}
                  placeholder="JINX8"
                  maxLength={8}
                  required
                  className="w-full bg-black/60 border border-white/15 rounded-2xl px-4 py-3.5 text-center text-lg text-white font-mono uppercase tracking-widest placeholder-zinc-500 font-extrabold"
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 block mb-1.5">Your Display Name</span>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="e.g. Sam"
                  maxLength={32}
                  required
                  className="w-full bg-black/60 border border-white/15 rounded-2xl px-4 py-3.5 text-sm text-white placeholder-zinc-400"
                />
              </label>

              <button
                type="submit"
                disabled={isSubmittingJoin}
                className="w-full py-3.5 rounded-2xl border border-white/20 hover:border-white/40 bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-60 text-white font-extrabold text-sm active:scale-95 transition-all cursor-pointer"
              >
                {isSubmittingJoin ? 'Joining…' : 'Join Room'}
              </button>
            </form>
          </div>
        </div>

        <div className="text-center">
          <button type="button" onClick={onExit} className="text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer">
            ← Return to Home
          </button>
        </div>
      </div>
    );
  }

  // -------------------- 2. CONNECTING / NOT FOUND / ENDED --------------------
  if (!roomLoaded) {
    return (
      <div role="status" className="w-full py-28 flex flex-col items-center justify-center gap-3 text-zinc-300">
        <div className="w-9 h-9 rounded-full border-2 border-brand-pink border-t-transparent animate-spin" />
        <span className="text-sm font-semibold">Connecting to room {roomCode}…</span>
      </div>
    );
  }

  if (!room || room.status === 'ended') {
    return (
      <div className="w-full max-w-lg mx-auto px-4 py-20 animate-fade-in">
        <div className="p-8 rounded-3xl glass-panel border border-rose-500/40 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="text-2xl font-extrabold text-white">
            {room?.status === 'ended' ? 'Room Closed' : 'Room Not Found'}
          </h2>
          <p className="text-sm text-zinc-300">
            {room?.status === 'ended'
              ? `Room ${roomCode} has been closed by the host.`
              : `We couldn't find an active room with code ${roomCode}. Check the code and try again.`}
          </p>
          <button
            type="button"
            onClick={() => {
              multiplayerService.clearSession();
              setRoomCode('');
              setJoinCodeInput('');
              setPlayerId('');
              setRoom(null);
              window.location.hash = '#/rooms';
            }}
            className="px-6 py-3 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-bold text-sm cursor-pointer"
          >
            Back to Rooms
          </button>
        </div>
      </div>
    );
  }

  // Shared floating reactions overlay — big emojis rising from random bottom positions
  const reactionsOverlay = (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 h-[380px] z-50 overflow-hidden">
      {reactions.slice(-12).map((r) => {
        const h = hashString(r.id);
        const leftPct = 8 + (h % 76); // spread across 8%..83% of viewport width
        const driftPx = ((h >> 8) % 65) - 32; // -32px..+32px drift
        const tiltDeg = ((h >> 16) % 21) - 10; // -10deg..+10deg tilt
        return (
          <div
            key={r.id}
            className="animate-reaction-float absolute bottom-4 flex flex-col items-center gap-1"
            style={{
              left: `${leftPct}%`,
              ['--rx-drift' as string]: `${driftPx}px`,
              ['--rx-tilt' as string]: `${tiltDeg}deg`,
            }}
          >
            <span
              className="text-5xl sm:text-6xl leading-none select-none"
              style={{ filter: 'drop-shadow(0 0 18px rgba(255,77,166,0.55)) drop-shadow(0 8px 14px rgba(0,0,0,0.7))' }}
            >
              {r.emoji}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-black/80 backdrop-blur-md border border-white/20 text-[11px] font-extrabold text-white shadow-lg whitespace-nowrap">
              {r.senderName}
            </span>
          </div>
        );
      })}
    </div>
  );

  // -------------------- 3. LOBBY --------------------
  if (room.status === 'lobby') {
    const selectedGames: GameId[] = (room.config.selectedGames || ['truth-or-dare' as GameId]).filter((g) => g !== 'chaos-mix');
    const selectedCats = room.config.categories || ['easy', 'medium'];

    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6 animate-fade-in">
        {reactionsOverlay}
        {renderAvatarPickerModal()}

        {/* Top Bar */}
        <div className="w-full flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="px-3.5 py-1.5 rounded-full bg-brand-pink/15 border border-brand-pink/40 text-xs font-bold text-pink-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Lobby
            </span>
            {isHost ? (
              <button
                type="button"
                onClick={() => handleToggleRoomPlayMode(room.playMode === 'online' ? 'in-person' : 'online')}
                className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full border cursor-pointer ${
                  room.playMode === 'online'
                    ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
                    : 'bg-brand-pink/15 border-brand-pink/50 text-pink-200'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{room.playMode === 'online' ? 'Online Mode' : 'In-Person Mode'} · Switch</span>
              </button>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full border border-white/15 text-zinc-200">
                <Globe className="w-3.5 h-3.5" />
                {room.playMode === 'online' ? 'Online Mode' : 'In-Person Mode'}
              </span>
            )}
            {isHost && myPlayer && (
              <button
                type="button"
                onClick={handleToggleHostSpectator}
                className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full border cursor-pointer ${
                  myPlayer.isSpectator
                    ? 'bg-purple-500/20 border-purple-400/60 text-purple-200'
                    : 'bg-white/[0.05] border-white/15 text-zinc-200'
                }`}
              >
                {myPlayer.isSpectator ? <Tv className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                <span>{myPlayer.isSpectator ? 'TV Screen Only' : 'Host + Player'}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleLeave}
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-zinc-200 hover:text-white flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Leave</span>
          </button>
        </div>

        {/* Big Jackbox Room Code + Inline QR Banner */}
        <div className="w-full p-6 sm:p-8 rounded-3xl glass-panel border border-brand-pink/35 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex-1 text-center md:text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 block mb-1">
              Scan QR or join at <span className="text-white font-bold">{SITE_HOST}</span>
            </span>
            <h2 className="text-5xl sm:text-7xl lg:text-8xl font-black text-brand-pink font-mono tracking-widest leading-none">
              {roomCode}
            </h2>
            <div className="flex items-center justify-center md:justify-start gap-3 mt-5 flex-wrap">
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2.5 px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-sm font-bold text-white flex items-center gap-2 cursor-pointer"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{isCopied ? 'Copied!' : 'Copy Invite Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowQRModal(true)}
                className="md:hidden py-2.5 px-5 rounded-xl bg-purple-950/70 border border-purple-400/50 text-sm font-bold text-purple-100 flex items-center gap-2 cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span>Show QR</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowQRModal(true)}
            title="Enlarge QR Code"
            className="hidden md:flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-white shadow-xl hover:scale-105 transition-transform cursor-pointer shrink-0"
          >
            <QRCodeImage value={roomUrl} size={136} alt={`QR code to join room ${roomCode}`} />
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-900">Scan to Join</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Players */}
          <div className="lg:col-span-6 p-6 rounded-3xl glass-panel border border-white/10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="text-sm font-extrabold uppercase text-white flex items-center gap-2 tabular-nums">
                <Users className="w-4 h-4 text-brand-pink" />
                Players ({activePlayers.length}{players.some((p) => p.isSpectator) ? ' + TV Host' : ''})
              </span>
              <span className="text-[11px] text-zinc-400">Tap your avatar to switch</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {players.map((p) => {
                const isMe = p.id === playerId;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                      isMe ? 'border-brand-pink/50 bg-brand-pink/10' : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        disabled={!isMe}
                        onClick={() => {
                          soundEffects.playClick();
                          setShowAvatarPicker(true);
                        }}
                        title={isMe ? 'Choose avatar' : undefined}
                        className={`rounded-full shrink-0 ${isMe ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'}`}
                      >
                        <RoomAvatar avatar={p.avatarEmoji} color={p.avatarColor} name={p.name} size="md" />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          <span className="text-sm font-bold text-white truncate">{p.name}</span>
                        </div>
                        <span className="text-[11px] text-zinc-300">
                          {p.isSpectator ? 'TV Screen Host' : p.isHost ? 'Host · Playing' : isMe ? 'You · Ready' : 'Ready'}
                        </span>
                      </div>
                    </div>
                    {isHost && !p.isHost && (
                      <button
                        type="button"
                        onClick={() => handleKick(p.id)}
                        aria-label={`Remove ${p.name}`}
                        className="text-zinc-300 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-950/40 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Lobby Reactions */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-center gap-2 flex-wrap">
              <span className="text-xs text-zinc-400 font-semibold mr-1">Test Buzz:</span>
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleReaction(emoji)}
                  aria-label={`Send ${emoji} reaction`}
                  className="px-2.5 py-1 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-base active:scale-125 transition-all cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Room Setup Controls */}
          <div className="lg:col-span-6 p-6 rounded-3xl glass-panel border border-white/10 space-y-5">
            <h3 className="text-sm font-extrabold uppercase text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-300" /> Game Setup
            </h3>

            {/* Difficulties */}
            <div>
              <span className="text-xs font-semibold text-zinc-300 block mb-2">Difficulty</span>
              <div className="flex flex-wrap gap-1.5">
                {ROOM_CATEGORIES.map((cat) => {
                  const selected = selectedCats.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      disabled={!isHost}
                      onClick={() => handleToggleRoomCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                        selected
                          ? 'bg-brand-pink/25 border-brand-pink text-white'
                          : 'bg-zinc-900 border-white/10 text-zinc-300 hover:border-white/25'
                      } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                    >
                      {CATEGORY_LABELS[cat]?.label || cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Games Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-300">Games ({selectedGames.length})</span>
                {isHost && (
                  <div className="flex gap-2 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => handleSetGamePreset([...SELECTABLE_GAME_IDS])}
                      className="text-purple-300 hover:text-white cursor-pointer"
                    >
                      All Games
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetGamePreset(['truth-or-dare', 'would-you-rather', 'most-likely-to', 'hot-takes', 'confessions'])}
                      className="text-pink-300 hover:text-white cursor-pointer"
                    >
                      Party Pack
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SELECTABLE_GAME_IDS.map((gid) => {
                  const g = GAMES_CONFIG[gid];
                  const active = selectedGames.includes(gid);
                  return (
                    <button
                      key={gid}
                      type="button"
                      disabled={!isHost}
                      onClick={() => handleToggleRoomGame(gid)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all ${
                        active
                          ? 'bg-purple-500/25 border-purple-400 text-purple-100'
                          : 'bg-zinc-900/80 border-white/10 text-zinc-400 hover:text-zinc-200'
                      } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                    >
                      {g.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rounds, Timer & Auto-Reveal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <div>
                <span className="text-xs font-semibold text-zinc-300 block mb-1.5">Rounds</span>
                <div className="flex flex-wrap gap-1.5">
                  {ROUND_OPTIONS.map((opt) => {
                    const active = room.config.roundCount === opt;
                    return (
                      <button
                        key={String(opt)}
                        type="button"
                        disabled={!isHost}
                        onClick={() => {
                          soundEffects.playClick();
                          void multiplayerService.updateRoomConfig(roomCode, { roundCount: opt });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border tabular-nums ${
                          active ? 'bg-brand-pink/25 border-brand-pink text-white' : 'bg-zinc-900 border-white/10 text-zinc-300'
                        } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        {opt === 'endless' ? '∞' : opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-zinc-300 block mb-1.5">Timer</span>
                <div className="flex flex-wrap gap-1.5">
                  {TIMER_OPTIONS.map((sec) => {
                    const active = (room.config.timerSeconds || 0) === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        disabled={!isHost}
                        onClick={() => {
                          soundEffects.playClick();
                          void multiplayerService.updateRoomConfig(roomCode, { timerSeconds: sec });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border tabular-nums ${
                          active ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100' : 'bg-zinc-900 border-white/10 text-zinc-300'
                        } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        {sec === 0 ? 'Off' : `${sec}s`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
              <div>
                <span className="font-bold text-white block">Auto-Reveal Votes</span>
                <span className="text-zinc-400">Automatically reveal once every player locks in</span>
              </div>
              {isHost ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    void multiplayerService.updateRoomAutoReveal(roomCode, room.autoReveal === false);
                  }}
                  className={`px-3.5 py-1.5 rounded-full font-bold border cursor-pointer transition-all ${
                    room.autoReveal !== false
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-zinc-900 border-white/15 text-zinc-400'
                  }`}
                >
                  {room.autoReveal !== false ? 'ON' : 'OFF'}
                </button>
              ) : (
                <span className="font-bold text-emerald-300">{room.autoReveal !== false ? 'ON' : 'OFF'}</span>
              )}
            </div>
          </div>
        </div>

        {isHost ? (
          <button
            type="button"
            onClick={handleStartGame}
            disabled={activePlayers.length < 1 || actionBusy}
            className="w-full py-4 rounded-2xl bg-brand-pink hover:bg-pink-500 disabled:opacity-50 text-white font-extrabold text-base shadow-neon-pink flex items-center justify-center gap-2.5 active:scale-95 transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>
              {activePlayers.length < 1
                ? 'Waiting for players to scan in…'
                : `Start Game (${activePlayers.length} ${activePlayers.length === 1 ? 'Player' : 'Players'})`}
            </span>
          </button>
        ) : (
          <div className="w-full py-4 px-6 rounded-2xl bg-white/[0.04] border border-white/10 text-center text-sm font-semibold text-zinc-200">
            Waiting for <span className="text-white font-bold">{room.hostName || 'host'}</span> to start the game…
          </div>
        )}

        <Modal isOpen={showQRModal} onClose={() => setShowQRModal(false)} title={`Join Room ${roomCode}`} maxWidthClass="max-w-xs" borderClass="border-brand-pink/40">
          <div className="text-center">
            <div className="w-56 h-56 mx-auto rounded-2xl bg-white p-2.5 flex items-center justify-center shadow-lg">
              <QRCodeImage value={roomUrl} size={204} alt={`QR code to join room ${roomCode}`} />
            </div>
            <p className="text-xs text-zinc-300 mt-4">Point any phone camera to join room <strong className="text-white font-mono">{roomCode}</strong>.</p>
          </div>
        </Modal>

        <AgeConfirmationModal
          isOpen={!!pendingAdultCat}
          onConfirm={() => {
            confirmAge();
            const cat = pendingAdultCat;
            setPendingAdultCat(null);
            if (cat) void applyCategoryToggle(cat);
          }}
          onCancel={() => setPendingAdultCat(null)}
        />
      </div>
    );
  }

  // -------------------- 4. WINNER PODIUM --------------------
  if (room.status === 'finished') {
    const standings = [...activePlayers].sort((a, b) => b.score - a.score);
    const podium = [standings[1], standings[0], standings[2]].filter(Boolean);

    return (
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 flex flex-col gap-8 items-center animate-fade-in">
        {reactionsOverlay}

        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-extrabold uppercase tracking-wider">
            <Trophy className="w-4 h-4" /> Game Over
          </span>
          <h2 className="text-4xl sm:text-6xl font-black uppercase text-white tracking-tight">
            {standings[0] ? `${standings[0].name} Wins!` : 'Final Results'}
          </h2>
        </div>

        {/* Podium */}
        {podium.length > 0 && (
          <div className="w-full flex items-end justify-center gap-3 sm:gap-6 pt-4">
            {podium.map((p) => {
              const rank = standings.indexOf(p) + 1;
              const isFirst = rank === 1;
              const isSecond = rank === 2;
              return (
                <div
                  key={p.id}
                  className={`flex-1 max-w-[190px] flex flex-col items-center p-4 sm:p-5 rounded-3xl glass-panel border text-center ${
                    isFirst
                      ? 'border-amber-400 bg-amber-950/30 pb-10 sm:pb-12 shadow-[0_0_35px_rgba(245,158,11,0.3)]'
                      : isSecond
                      ? 'border-zinc-300/50 pb-6 sm:pb-8'
                      : 'border-amber-700/60 pb-4 sm:pb-5'
                  }`}
                >
                  {isFirst ? (
                    <Crown className="w-8 h-8 text-amber-400 mb-2 animate-bounce" />
                  ) : (
                    <Award className={`w-6 h-6 mb-2 ${isSecond ? 'text-zinc-200' : 'text-amber-600'}`} />
                  )}
                  <RoomAvatar avatar={p.avatarEmoji} color={p.avatarColor} name={p.name} size="lg" className="mb-2" />
                  <span className="text-xs font-extrabold uppercase text-zinc-400">#{rank}</span>
                  <span className="text-base sm:text-lg font-black text-white truncate max-w-full">{p.name}</span>
                  <span className="text-lg sm:text-2xl font-black text-brand-pink tabular-nums mt-1">{p.score} pts</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Full Standings */}
        <div className="w-full p-5 sm:p-6 rounded-3xl glass-panel border border-white/10 space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-300 mb-3">Final Leaderboard</h3>
          {standings.map((p, idx) => (
            <div key={p.id} className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-sm font-black text-zinc-400 w-6 tabular-nums">#{idx + 1}</span>
                <RoomAvatar avatar={p.avatarEmoji} color={p.avatarColor} name={p.name} size="sm" />
                <span className="text-sm font-bold text-white truncate">{p.name}</span>
              </div>
              <span className="text-sm font-black text-pink-300 tabular-nums">{p.score} pts</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        {isHost ? (
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={handlePlayAgain}
              disabled={actionBusy}
              className="px-7 py-3.5 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-sm shadow-neon-pink flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={handleReturnToLobby}
              disabled={actionBusy}
              className="px-6 py-3.5 rounded-2xl bg-purple-950/70 hover:bg-purple-900 border border-purple-400/50 text-purple-100 font-bold text-sm cursor-pointer"
            >
              Back to Lobby
            </button>
            <button
              type="button"
              onClick={handleCloseRoom}
              className="px-5 py-3.5 rounded-2xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-bold text-sm cursor-pointer"
            >
              Close Room
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-zinc-300">Waiting for <strong className="text-white">{room.hostName}</strong> to start another round…</p>
            <button
              type="button"
              onClick={handleLeave}
              className="px-5 py-2.5 rounded-xl border border-white/15 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer"
            >
              Leave Room
            </button>
          </div>
        )}
      </div>
    );
  }

  // -------------------- 5. ACTIVE MULTIPLAYER ROUND --------------------
  const isTodChoosing = activeGameId === 'truth-or-dare' && room.todPhase === 'choosing';
  const isTodActive = activeGameId === 'truth-or-dare' && room.todPhase !== 'choosing';
  const isSpotlightGame = isTodActive || activeGameId === 'dare-roulette' || activeGameId === 'hot-seat';
  const isFinalRound = room.config.roundCount !== 'endless' && room.currentRound >= room.config.roundCount;
  const formattedPrompt = currentPrompt
    ? formatPromptText(currentPrompt.text, {
        players: activePlayers.map((p) => p.name),
        activePlayer: turnPlayer?.name || null,
        playMode: room.playMode || playMode,
        seed: `${room.currentRound}-${currentPrompt.id}`,
      })
    : '';
  const roomPromptFontClass =
    formattedPrompt.length > 160
      ? 'text-2xl sm:text-3xl lg:text-4xl'
      : formattedPrompt.length > 100
      ? 'text-2xl sm:text-4xl lg:text-5xl'
      : 'text-3xl sm:text-5xl lg:text-6xl';
  const genericOptions = getGameOptionSet(activeGameId);

  const playerVoteById = (vote: string | number | null | undefined) => {
    if (!vote) return '';
    if (activeGameId === 'most-likely-to' || activeGameId === 'point-and-drink') {
      const target = players.find((p) => p.id === String(vote));
      return target ? target.name : String(vote);
    }
    return String(vote);
  };

  // Compute revealed tallies + deterministic anonymous confession shuffle
  const voteCounts: Record<string, { count: number; voters: string[] }> = {};
  activePlayers.forEach((p) => {
    if (p.currentVote !== null && p.currentVote !== undefined && p.currentVote !== '') {
      const label = playerVoteById(p.currentVote);
      if (!voteCounts[label]) voteCounts[label] = { count: 0, voters: [] };
      voteCounts[label].count += 1;
      voteCounts[label].voters.push(p.name);
    }
  });
  const totalVotes = Object.values(voteCounts).reduce((sum, entry) => sum + entry.count, 0);
  const sortedVoteEntries = Object.entries(voteCounts).sort((a, b) => b[1].count - a[1].count);
  const winnerLabel = sortedVoteEntries[0]?.[0];
  const winnerPlayer = (activeGameId === 'most-likely-to' || activeGameId === 'point-and-drink')
    ? activePlayers.find((p) => p.name === winnerLabel)
    : undefined;

  const shuffledConfessions = activePlayers
    .filter((p) => !!p.currentAnswer)
    .sort((a, b) => hashString(`${room.currentRound}-${a.id}`) - hashString(`${room.currentRound}-${b.id}`));

  const progressPct = activePlayers.length > 0 ? Math.min(100, Math.round((submittedActivePlayers.length / activePlayers.length) * 100)) : 0;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 sm:py-6 flex flex-col gap-5 sm:gap-6 relative animate-fade-in">
      {reactionsOverlay}

      {/* Streamlined Top Bar */}
      <div className="w-full flex items-center justify-between text-xs sm:text-sm text-zinc-300 pb-3 border-b border-white/[0.08] flex-wrap gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-pink-200 font-extrabold bg-brand-pink/15 px-3 py-1 rounded-full border border-brand-pink/40 tracking-wider">
            {roomCode}
          </span>
          <span className="font-bold text-white bg-white/[0.08] px-3 py-1 rounded-full tabular-nums">
            Round {room.currentRound}{room.config.roundCount !== 'endless' ? ` / ${room.config.roundCount}` : ''}
          </span>
          {secondsLeft !== null && (
            <span
              className={`font-extrabold px-3 py-1 rounded-full flex items-center gap-1 tabular-nums border ${
                secondsLeft <= 5
                  ? 'bg-rose-950 text-rose-200 border-rose-500 animate-pulse'
                  : 'bg-zinc-900 text-zinc-100 border-white/15'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> {secondsLeft}s
            </span>
          )}
        </div>

        <div
          className="px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider border shadow-sm"
          style={{
            borderColor: `${activeMetadata.themeColor}55`,
            backgroundColor: `${activeMetadata.themeColor}18`,
            color: activeMetadata.themeColor,
          }}
        >
          {activeMetadata.title}
        </div>

        <div className="flex items-center gap-3">
          {isHost && (
            <button
              type="button"
              onClick={handleEndGame}
              className="px-3 py-1 rounded-xl bg-amber-950/50 border border-amber-500/35 text-xs font-bold text-amber-300 hover:text-amber-100 hover:border-amber-400/60 transition-colors cursor-pointer"
            >
              End Game
            </button>
          )}
          <button type="button" onClick={handleLeave} className="hover:text-white flex items-center gap-1.5 font-semibold transition-colors cursor-pointer">
            <LogOut className="w-4 h-4" /> <span>Leave</span>
          </button>
        </div>
      </div>

      {/* Hero Main Game Card */}
      <div
        key={`${room.currentRound}-${room.todPhase || 'a'}-${currentPrompt?.id || 'choose'}`}
        className="w-full min-h-[360px] sm:min-h-[460px] lg:min-h-[520px] p-7 sm:p-12 lg:p-16 rounded-3xl glass-panel border-2 text-center flex flex-col justify-between items-center relative overflow-hidden card-flip-in"
        style={{
          borderColor: `${activeMetadata.themeColor}65`,
          boxShadow: `0 0 55px -20px ${activeMetadata.themeColor}55, inset 0 1px 0 rgba(255,255,255,0.08)`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            background: `radial-gradient(ellipse at top, ${activeMetadata.themeColor}66 0%, transparent 65%)`,
          }}
        />
        {isTodChoosing ? (
          <div className="relative z-10 my-auto py-4 space-y-5 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-brand-pink/20 border border-brand-pink/50 text-pink-200 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Room Vote
            </span>
            <h3 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white flex items-center justify-center gap-4 flex-wrap leading-tight">
              {turnPlayer ? (
                <>
                  <RoomAvatar avatar={turnPlayer.avatarEmoji} color={turnPlayer.avatarColor} name={turnPlayer.name} size="xl" />
                  <span>{turnPlayer.name}&apos;s Turn!</span>
                </>
              ) : (
                'Vote for the next turn!'
              )}
            </h3>
            <p className="text-sm sm:text-lg text-zinc-300">
              Lock in <strong className="text-pink-300">Truth</strong>, <strong className="text-purple-300">Dare</strong>, or <strong className="text-amber-300">Double Dare</strong> on your phone!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs sm:text-sm font-extrabold tabular-nums">
              <span className="px-4 py-2 rounded-full bg-brand-pink/20 border border-brand-pink/45 text-pink-100">
                Truth: {activePlayers.filter((p) => p.currentVote === 'Truth').length}
              </span>
              <span className="px-4 py-2 rounded-full bg-brand-violet/20 border border-brand-violet/45 text-purple-100">
                Dare: {activePlayers.filter((p) => p.currentVote === 'Dare').length}
              </span>
              <span className="px-4 py-2 rounded-full bg-amber-950/70 border border-amber-400/50 text-amber-100">
                Double Dare: {activePlayers.filter((p) => p.currentVote === 'Double Dare').length}
              </span>
            </div>
          </div>
        ) : (
          <div className="relative z-10 w-full flex-1 flex flex-col items-center justify-between gap-6">
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              {isSpotlightGame && turnPlayer && (
                <span className="px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-100 text-xs sm:text-sm font-extrabold uppercase flex items-center gap-2 shadow-sm">
                  <RoomAvatar avatar={turnPlayer.avatarEmoji} color={turnPlayer.avatarColor} name={turnPlayer.name} size="xs" />
                  <span>{turnPlayer.name}&apos;s Turn</span>
                </span>
              )}
              {activeGameId === 'truth-or-dare' && room.todChoice && (
                <span className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold uppercase border flex items-center gap-1.5 ${
                  room.todChoice === 'double-dare'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                    : room.todChoice === 'dare'
                    ? 'bg-brand-violet/20 border-brand-violet/60 text-purple-100'
                    : 'bg-brand-pink/20 border-brand-pink/60 text-pink-100'
                }`}>
                  {room.todChoice === 'double-dare' ? <Zap className="w-4 h-4" /> : room.todChoice === 'dare' ? <Flame className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  {room.todChoice === 'double-dare' ? 'Double Dare (+4)' : room.todChoice === 'dare' ? 'Dare (+2)' : 'Truth (+1)'}
                </span>
              )}
            </div>

            <p className={`${roomPromptFontClass} font-black text-white leading-tight my-auto max-w-5xl px-2 drop-shadow-[0_2px_20px_rgba(0,0,0,0.4)]`}>
              {currentPrompt ? `"${formattedPrompt}"` : 'Waiting for next round…'}
            </p>

            {currentPrompt && <AdminPromptControls prompt={currentPrompt} />}
          </div>
        )}

        {/* Revealed Results */}
        {room.revealResults ? (
          <div className="relative z-10 animate-scale-in w-full max-w-3xl p-5 sm:p-6 rounded-2xl bg-black/75 border border-brand-pink/35 mt-6 text-left">
            <div className="flex items-center justify-between gap-2 mb-4 pb-2 border-b border-white/10">
              <span className="text-xs font-bold uppercase text-pink-200 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" /> Room Results
              </span>
              <span className="text-xs text-zinc-300 tabular-nums">
                {activePlayers.filter((p) => !!p.currentVote || !!p.currentAnswer).length} / {activePlayers.length} responded
              </span>
            </div>

            <div className="space-y-3">
              {sortedVoteEntries.map(([option, entry]) => {
                const pct = totalVotes > 0 ? Math.round((entry.count / totalVotes) * 100) : 0;
                const isWinner = option === winnerLabel && totalVotes > 0;
                return (
                  <div key={option} className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-white font-bold tabular-nums gap-2">
                      <span className="flex items-center gap-1.5 truncate">
                        {isWinner && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        <span className="truncate">{option}</span>
                      </span>
                      <span className="shrink-0">{entry.count} ({pct}%)</span>
                    </div>
                    <div className="w-full h-3.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          isWinner ? 'bg-gradient-to-r from-brand-pink to-amber-400' : 'bg-brand-violet/80'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-zinc-400">{entry.voters.join(', ')}</p>
                  </div>
                );
              })}

              {isHost && winnerPlayer && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleAwardBonus(winnerPlayer, 10)}
                    className="px-4 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-bold hover:bg-amber-500/30 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" /> Award {winnerPlayer.name} +10 pts
                  </button>
                </div>
              )}

              {shuffledConfessions.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <span className="text-xs font-bold text-purple-200 block">Anonymous Confessions (Shuffled):</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {shuffledConfessions.map((p, idx) => (
                      <div key={p.id} className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-500/40 text-sm text-white">
                        <span className="text-[10px] font-bold uppercase text-purple-300 block mb-1">Secret #{idx + 1}</span>
                        <span className="italic">&ldquo;{p.currentAnswer}&rdquo;</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {totalVotes === 0 && shuffledConfessions.length === 0 && (
                <p className="text-xs text-zinc-300 text-center py-2">No votes were submitted this round.</p>
              )}
            </div>
          </div>
        ) : (
          (myPlayer?.isSpectator || hasVotedThisRound || !isSpotlightGame) && (
            <p className="relative z-10 text-xs font-semibold text-zinc-400 uppercase tracking-wider mt-4">
              {myPlayer?.isSpectator
                ? 'Players are answering on their phones…'
                : hasVotedThisRound
                ? 'Choice locked — waiting for reveal'
                : 'Lock in your choice below'}
            </p>
          )
        )}
      </div>

      {/* Compact Player Lock-In Bar + Reactions Dock */}
      <div className="w-full flex flex-col lg:flex-row items-center justify-between gap-4 px-1">
        {activePlayers.length > 0 ? (
          <div className="flex-1 w-full space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-300">
              <span className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="tabular-nums">{submittedActivePlayers.length} / {activePlayers.length} locked in</span>
              </span>
              {room.autoReveal !== false && !room.revealResults && !isTodActive && activeGameId !== 'dare-roulette' && (
                <span className="text-[11px] text-zinc-400">Auto-reveals when ready</span>
              )}
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-brand-pink via-purple-500 to-cyan-400 transition-all duration-500" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {activePlayers.map((p) => {
                const locked = isPlayerSubmitted(p);
                const isSpotlight = isSpotlightGame && turnPlayer?.id === p.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold transition-all ${
                      isSpotlight
                        ? 'bg-amber-950/60 border-amber-400 text-amber-100 shadow-sm'
                        : locked
                        ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300'
                    }`}
                  >
                    <RoomAvatar avatar={p.avatarEmoji} color={p.avatarColor} name={p.name} size="xs" />
                    <span className="truncate max-w-[90px]">{p.name}</span>
                    {locked && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    {isSpotlight && <Crown className="w-3 h-3 text-amber-400" />}
                  </div>
                );
              })}
            </div>
          </div>
        ) : <div />}

        {/* Synced Emoji Reactions Dock */}
        <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-zinc-950/75 border border-white/10 backdrop-blur-md shrink-0 shadow-lg">
          {REACTION_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleReaction(emoji)}
              aria-label={`Send ${emoji} reaction`}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/[0.05] hover:bg-brand-pink/25 hover:border-brand-pink/50 border border-transparent text-xl sm:text-2xl flex items-center justify-center hover:-translate-y-1 active:scale-125 transition-all cursor-pointer"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>

      {/* Phone Controller Input (hidden for TV-only spectator host) */}
      {!room.revealResults && myPlayer && !myPlayer.isSpectator && (
        <div className="w-full flex flex-col items-center gap-3">
          {hasVotedThisRound ? (
            <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/45 text-emerald-200 text-sm font-bold flex items-center gap-2">
              <Check className="w-5 h-5" />
              <span>Locked in! Waiting for the rest of the room…</span>
            </div>
          ) : (
            <div className="w-full max-w-2xl">
              {isTodChoosing ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button type="button" onClick={() => handleGuestVote('Truth')} className="p-4 rounded-2xl bg-brand-pink/20 border border-brand-pink/60 hover:bg-brand-pink/30 text-pink-100 font-extrabold text-sm flex flex-col items-center gap-1 cursor-pointer">
                    <Sparkles className="w-5 h-5 text-brand-pink" />
                    <span>Truth (+1)</span>
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Dare')} className="p-4 rounded-2xl bg-brand-violet/20 border border-brand-violet/60 hover:bg-brand-violet/30 text-purple-100 font-extrabold text-sm flex flex-col items-center gap-1 cursor-pointer">
                    <Flame className="w-5 h-5 text-purple-300" />
                    <span>Dare (+2)</span>
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Double Dare')} className="p-4 rounded-2xl bg-amber-950/60 border border-amber-400/60 hover:bg-amber-900/70 text-amber-100 font-extrabold text-sm flex flex-col items-center gap-1 cursor-pointer">
                    <Zap className="w-5 h-5 text-amber-300" />
                    <span>Double Dare (+4)</span>
                  </button>
                </div>
              ) : activeGameId === 'would-you-rather' && currentPrompt?.optionA && currentPrompt?.optionB ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button type="button" onClick={() => handleGuestVote(currentPrompt.optionA!)} className="p-4 rounded-2xl bg-cyan-950/50 border border-cyan-500/50 hover:bg-cyan-900/60 text-cyan-100 font-bold text-sm cursor-pointer">
                    A: {currentPrompt.optionA}
                  </button>
                  <button type="button" onClick={() => handleGuestVote(currentPrompt.optionB!)} className="p-4 rounded-2xl bg-pink-950/50 border border-pink-500/50 hover:bg-pink-900/60 text-pink-100 font-bold text-sm cursor-pointer">
                    B: {currentPrompt.optionB}
                  </button>
                </div>
              ) : activeGameId === 'red-flag-green-flag' ? (
                <div className="flex flex-wrap gap-2.5 justify-center">
                  <button type="button" onClick={() => handleGuestVote('Red Flag')} className="flex-1 min-w-[110px] py-3.5 rounded-2xl bg-red-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer">
                    <Flag className="w-4 h-4 fill-current" /> Red Flag
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Green Flag')} className="flex-1 min-w-[110px] py-3.5 rounded-2xl bg-emerald-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer">
                    <Flag className="w-4 h-4 fill-current" /> Green Flag
                  </button>
                  <button type="button" onClick={() => handleGuestVote('It Depends')} className="flex-1 min-w-[110px] py-3.5 rounded-2xl bg-amber-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer">
                    <HelpCircle className="w-4 h-4" /> It Depends
                  </button>
                </div>
              ) : activeGameId === 'hot-takes' ? (
                <div className="flex gap-3 justify-center">
                  <button type="button" onClick={() => handleGuestVote('Agree')} className="flex-1 max-w-[210px] py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer">
                    <ThumbsUp className="w-4 h-4" /> Agree
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Disagree')} className="flex-1 max-w-[210px] py-3.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer">
                    <ThumbsDown className="w-4 h-4" /> Disagree
                  </button>
                </div>
              ) : (activeGameId === 'most-likely-to' || activeGameId === 'point-and-drink') && activePlayers.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {activePlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleGuestVote(p.id)}
                      className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/15 hover:border-brand-pink text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RoomAvatar avatar={p.avatarEmoji} color={p.avatarColor} name={p.name} size="sm" />
                      <span className="truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
              ) : activeGameId === 'confessions' ? (
                <form onSubmit={handleGuestAnswer} className="flex gap-2.5">
                  <input
                    type="text"
                    aria-label="Your secret confession"
                    value={guestAnswer}
                    onChange={(e) => setGuestAnswer(e.target.value)}
                    maxLength={280}
                    placeholder="Type your anonymous confession…"
                    className="flex-1 bg-black/60 border border-white/15 rounded-2xl px-4 py-3.5 text-sm text-white placeholder-zinc-400"
                  />
                  <button type="submit" className="px-5 py-3.5 rounded-2xl bg-brand-violet hover:bg-purple-500 text-white font-bold text-sm cursor-pointer">Send</button>
                </form>
              ) : genericOptions ? (
                <div className="flex gap-3 justify-center flex-wrap">
                  {genericOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleGuestVote(opt)}
                      className="px-6 py-3.5 rounded-2xl bg-white/[0.08] hover:bg-brand-pink/30 border border-white/20 hover:border-brand-pink text-white font-bold text-sm cursor-pointer"
                    >
                      {activeGameId === 'truth-or-sip' && isNonAlcoholic && opt === 'Took the Penalty' ? 'Did the Forfeit' : opt}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex gap-3 justify-center flex-wrap">
                  <button type="button" onClick={() => handleGuestVote('Did It!')} className="px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm cursor-pointer">
                    Did It!
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Chickened Out')} className="px-7 py-3.5 rounded-2xl bg-amber-950/70 border border-amber-500/50 text-amber-200 hover:bg-amber-900 font-bold text-sm cursor-pointer">
                    Chickened Out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Redesigned Host Control Panel */}
      {isHost && (
        <div
          className="w-full rounded-3xl border border-brand-pink/40 overflow-hidden backdrop-blur-xl"
          style={{
            background: 'linear-gradient(145deg, rgba(24, 12, 34, 0.92) 0%, rgba(12, 12, 18, 0.94) 55%, rgba(18, 12, 30, 0.92) 100%)',
            boxShadow: '0 14px 40px -18px rgba(255, 77, 166, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
          }}
        >
          {/* Console Header */}
          <div className="px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.02] flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-pink/30 to-purple-500/30 border border-brand-pink/50 flex items-center justify-center shadow-neon-pink/30">
                <Crown className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-white block leading-tight">Host Panel</span>
                <span className="text-[11px] font-semibold text-pink-200/80">
                  {isTodChoosing ? 'Waiting for room vote' : room.revealResults ? 'Results revealed' : 'Round in progress'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isTodChoosing && !room.revealResults && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleSkipPrompt}
                  className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-zinc-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" /> Swap Card
                </button>
              )}
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleReturnToLobby}
                className="px-3.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/15 text-zinc-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" /> Lobby
              </button>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* Primary Action Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {isTodChoosing ? (
                <div className="w-full flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleActivateTodChoice()}
                    className="flex-1 min-w-[200px] px-6 py-3 rounded-2xl bg-gradient-to-r from-brand-pink to-brand-violet hover:from-pink-500 hover:to-purple-500 text-white text-sm font-black shadow-neon-pink transition-all active:scale-95 cursor-pointer"
                  >
                    Draw Winning Choice
                  </button>
                  <button type="button" disabled={actionBusy} onClick={() => handleActivateTodChoice('truth')} className="px-4 py-3 rounded-2xl bg-brand-pink/20 hover:bg-brand-pink/30 border border-brand-pink/50 text-pink-100 text-xs font-extrabold cursor-pointer transition-all">
                    Truth
                  </button>
                  <button type="button" disabled={actionBusy} onClick={() => handleActivateTodChoice('dare')} className="px-4 py-3 rounded-2xl bg-brand-violet/20 hover:bg-brand-violet/30 border border-brand-violet/50 text-purple-100 text-xs font-extrabold cursor-pointer transition-all">
                    Dare
                  </button>
                  <button type="button" disabled={actionBusy} onClick={() => handleActivateTodChoice('double-dare')} className="px-4 py-3 rounded-2xl bg-amber-950/70 hover:bg-amber-900/80 border border-amber-400/55 text-amber-100 text-xs font-extrabold cursor-pointer transition-all">
                    Double Dare
                  </button>
                </div>
              ) : (
                <div className="w-full flex flex-wrap items-center gap-2.5">
                  {(isTodActive || activeGameId === 'dare-roulette') && turnPlayer && (() => {
                    const winPts = activeGameId === 'dare-roulette'
                      ? 2
                      : room.todChoice === 'double-dare'
                      ? 4
                      : room.todChoice === 'dare'
                      ? 2
                      : 1;
                    return (
                      <>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleRecordOutcome(turnPlayer, 'done', winPts)}
                          className="flex-1 min-w-[140px] px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 shadow-neon-green/40 transition-all active:scale-95 cursor-pointer"
                        >
                          <Check className="w-4 h-4" /> Did It! (+{winPts})
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleRecordOutcome(turnPlayer, 'chicken', -1)}
                          className="flex-1 min-w-[155px] px-5 py-3 rounded-2xl bg-amber-950/80 hover:bg-amber-900/90 border border-amber-400/55 text-amber-100 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                        >
                          <AlertTriangle className="w-4 h-4 text-amber-300" /> Chickened Out (-1)
                        </button>
                      </>
                    );
                  })()}
                  {!room.revealResults ? (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleReveal}
                      className="flex-1 min-w-[160px] px-6 py-3 rounded-2xl bg-gradient-to-r from-brand-violet to-purple-500 hover:from-purple-500 hover:to-violet-400 text-white text-xs sm:text-sm font-black shadow-neon-violet transition-all active:scale-95 cursor-pointer"
                    >
                      Reveal Votes
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleNextRound}
                      className="flex-1 min-w-[180px] px-6 py-3 rounded-2xl bg-gradient-to-r from-brand-pink to-brand-violet hover:from-pink-500 hover:to-purple-500 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 shadow-neon-pink transition-all active:scale-95 cursor-pointer"
                    >
                      <span>{isFinalRound ? 'Final Podium' : 'Next Round'}</span>
                      {isFinalRound ? <Trophy className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Live Scoreboard Strip */}
            {activePlayers.length > 0 && (
              <div className="p-3 rounded-2xl bg-black/45 border border-white/[0.06] space-y-2.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 px-1 block">
                  Live Standings
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {[...activePlayers].sort((a, b) => b.score - a.score).map((p, idx) => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs tabular-nums ${
                        idx === 0
                          ? 'bg-amber-950/30 border-amber-400/40'
                          : 'bg-white/[0.03] border-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`font-black w-5 text-center shrink-0 ${idx === 0 ? 'text-amber-300' : 'text-zinc-500'}`}>
                          #{idx + 1}
                        </span>
                        <RoomAvatar avatar={p.avatarEmoji} color={p.avatarColor} name={p.name} size="xs" />
                        <span className="font-bold text-white truncate">{p.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-pink-300 font-black">{p.score} pts</span>
                        <button
                          type="button"
                          onClick={() => handleAwardBonus(p, 10)}
                          aria-label={`Award 10 points to ${p.name}`}
                          className="p-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/45 text-emerald-300 hover:bg-emerald-900 hover:text-white transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
