import React, { useState, useEffect, useRef } from 'react';
import {
  multiplayerService,
  MultiplayerRoom,
  MultiplayerPlayer,
  RoomReaction,
} from '../services/multiplayerService';
import { GameCategory, GameId, PartyModeConfig, PlayMode } from '../types/game';
import { GAMES_CONFIG, CATEGORY_LABELS } from '../data/gamesConfig';
import { getPartyPromptPool } from '../utils/partyPrompts';
import { partyRequiresAdultConfirmation, requiresAdultConfirmation } from '../utils/contentPolicy';
import { AgeConfirmationModal } from '../components/common/AgeConfirmationModal';
import { Modal } from '../components/common/Modal';
import { QRCodeImage } from '../components/common/QRCodeImage';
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
} from 'lucide-react';
import { useLivePrompt } from '../hooks/useLivePrompt';
import { AdminPromptControls } from '../components/admin/AdminPromptControls';
import { formatPromptText, getDynamicPromptFontClass } from '../utils/promptTemplates';
import { Flame, Zap, AlertTriangle } from 'lucide-react';

interface MultiplayerRoomPageProps {
  initialRoomCode?: string;
  onExit: () => void;
}

const TOTAL_GAMES = Object.keys(GAMES_CONFIG).length;
const ROOM_CATEGORIES: GameCategory[] = ['easy', 'medium', 'couples', 'spicy', 'extreme'];
const REACTION_EMOJIS = ['🔥', '😱', '😂', '👏', '💀'];

export const MultiplayerRoomPage: React.FC<MultiplayerRoomPageProps> = ({
  initialRoomCode,
  onExit,
}) => {
  const { showToast } = useToast();
  const { playMode, setPlayMode, isAgeConfirmed, confirmAge } = useGameSettings();

  const savedSession = multiplayerService.loadSession(initialRoomCode || undefined);
  const [roomCode, setRoomCode] = useState<string>(initialRoomCode?.toUpperCase() || savedSession?.roomCode || '');
  const [playerId, setPlayerId] = useState<string>(savedSession?.playerId || '');
  const [playerName, setPlayerName] = useState<string>(savedSession?.playerName || '');
  const [room, setRoom] = useState<MultiplayerRoom | null>(null);
  const currentPrompt = useLivePrompt(room?.currentPrompt);
  const [players, setPlayers] = useState<MultiplayerPlayer[]>([]);
  const [reactions, setReactions] = useState<RoomReaction[]>([]);
  const seenPromptIdsRef = useRef<Set<string>>(new Set());

  const [showQRModal, setShowQRModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [guestAnswer, setGuestAnswer] = useState<string>('');
  const [hasVotedThisRound, setHasVotedThisRound] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (initialRoomCode && !playerId) {
      setRoomCode(initialRoomCode.toUpperCase());
    }
  }, [initialRoomCode, playerId]);

  useEffect(() => {
    if (room?.playMode && room.playMode !== playMode) {
      setPlayMode(room.playMode);
    }
  }, [room?.playMode, playMode, setPlayMode]);

  // Real-time room, players, and reactions subscriptions
  useEffect(() => {
    if (!roomCode || !playerId) return;

    const unsubRoom = multiplayerService.subscribeToRoom(roomCode, (updatedRoom) => {
      setRoom((prev) => {
        if (updatedRoom && prev && updatedRoom.currentRound !== prev.currentRound) {
          setHasVotedThisRound(false);
          setGuestAnswer('');
        }
        return updatedRoom;
      });
    });

    const unsubPlayers = multiplayerService.subscribeToPlayers(roomCode, (updatedPlayers) => {
      setPlayers(updatedPlayers);
      const me = updatedPlayers.find((p) => p.id === playerId);
      if (me) {
        setHasVotedThisRound(!!me.hasSubmitted);
      } else if (updatedPlayers.length > 0) {
        showToast('You were removed from the room.', 'info');
        multiplayerService.clearSession();
        setRoomCode('');
        setPlayerId('');
      }
    });

    const unsubReactions = multiplayerService.subscribeToReactions(roomCode, setReactions);

    return () => {
      unsubRoom();
      unsubPlayers();
      unsubReactions();
    };
  }, [roomCode, playerId]);

  // Live synced countdown timer
  useEffect(() => {
    if (!room?.timerEndsAt || room.revealResults) {
      setSecondsLeft(null);
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((room.timerEndsAt! - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [room?.timerEndsAt, room?.revealResults]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    soundEffects.playClick();
    const defaultConfig: PartyModeConfig = {
      playMode,
      playerNames: [playerName.trim()],
      selectedGames: Object.keys(GAMES_CONFIG) as GameId[],
      categories: ['easy', 'medium', 'spicy'],
      roundCount: 20,
      enableChaosWheel: false,
      enableMysteryCards: false,
      enableScoring: true,
      timerSeconds: 30,
      contentBoundary: 'clean',
    };

    const res = await multiplayerService.createRoom(playerName.trim(), defaultConfig, playMode);
    multiplayerService.saveSession(res.roomCode, res.playerId, playerName.trim());
    setRoomCode(res.roomCode);
    setPlayerId(res.playerId);
    seenPromptIdsRef.current = new Set();
    window.location.hash = `#/room/${res.roomCode}`;
    showToast(`Room created! Code: ${res.roomCode}`, 'success');
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode.trim() || !playerName.trim()) return;
    soundEffects.playClick();
    const cleanCode = roomCode.trim().toUpperCase();
    const res = await multiplayerService.joinRoom(cleanCode, playerName.trim());
    if (res.success) {
      multiplayerService.saveSession(cleanCode, res.playerId, playerName.trim());
      setRoomCode(cleanCode);
      setPlayerId(res.playerId);
      window.location.hash = `#/room/${cleanCode}`;
      showToast('Joined party room!', 'success');
    } else {
      showToast(res.error || 'Failed to join room', 'error');
    }
  };

  const handleLeave = async () => {
    if (roomCode && playerId) {
      await multiplayerService.leaveRoom(roomCode, playerId);
    }
    setRoomCode('');
    setPlayerId('');
    setRoom(null);
    onExit();
  };

  const isHost = players.find((p) => p.id === playerId)?.isHost || false;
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

  const handleToggleRoomCategory = async (cat: GameCategory) => {
    if (!isHost || !room) return;
    const current = room.config.categories || ['easy', 'medium'];
    const exists = current.includes(cat);
    if (exists && current.length <= 1) return;
    const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
    const boundary = next.some(requiresAdultConfirmation) ? 'all' : 'clean';
    await multiplayerService.updateRoomConfig(roomCode, { categories: next, contentBoundary: boundary });
  };

  const pickFreshPrompt = (gameId: GameId, cfg: PartyModeConfig, mode: PlayMode, todType?: 'truth' | 'dare') => {
    let pool = getPartyPromptPool(gameId, { ...cfg, playMode: mode });
    if (gameId === 'truth-or-dare' && todType) {
      const typed = pool.filter((p) => p.type === todType);
      if (typed.length > 0) pool = typed;
    }
    const unseen = pool.filter((p) => !seenPromptIdsRef.current.has(p.id));
    const source = unseen.length > 0 ? unseen : pool;
    const chosen = source[Math.floor(Math.random() * source.length)];
    if (chosen) seenPromptIdsRef.current.add(chosen.id);
    return chosen || null;
  };

  const handleStartGame = async () => {
    if (!isHost || !room) return;
    soundEffects.playSuccess();
    const currentMode = room.playMode || playMode || 'in-person';
    const firstGameId = room.config.selectedGames[0] || 'truth-or-dare';
    if (firstGameId === 'truth-or-dare') {
      await multiplayerService.startTruthOrDareChoice(roomCode, 1);
      return;
    }
    const firstPrompt = pickFreshPrompt(firstGameId, room.config, currentMode);
    if (!firstPrompt) {
      showToast('No cards match the selected categories.', 'error');
      return;
    }
    await multiplayerService.startRoomGame(roomCode, firstPrompt, room.config.timerSeconds || 0);
  };

  const handleNextRound = async () => {
    if (!isHost || !room) return;
    soundEffects.playClick();
    const currentMode = room.playMode || playMode || 'in-person';
    const games = room.config.selectedGames.filter((g) => g !== 'chaos-mix');
    const nextGame = games[Math.floor(Math.random() * games.length)] || 'truth-or-dare';
    if (nextGame === 'truth-or-dare') {
      await multiplayerService.startTruthOrDareChoice(roomCode, room.currentRound + 1);
      return;
    }
    const nextPrompt = pickFreshPrompt(nextGame, room.config, currentMode);
    if (!nextPrompt) {
      showToast('No cards match the room categories.', 'error');
      return;
    }
    await multiplayerService.nextRound(roomCode, nextGame, nextPrompt, room.currentRound + 1, room.config.timerSeconds || 0);
  };

  const handleActivateTodChoice = async (overrideChoice?: 'truth' | 'dare' | 'double-dare') => {
    if (!isHost || !room) return;
    const currentMode = room.playMode || playMode || 'in-person';
    let chosen: 'truth' | 'dare' | 'double-dare';
    if (overrideChoice) {
      chosen = overrideChoice;
    } else {
      const tally: Record<'truth' | 'dare' | 'double-dare', number> = { truth: 0, dare: 0, 'double-dare': 0 };
      players.forEach((p) => {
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
  };

  const handleAwardOutcomePoints = async (targetId: string, delta: number) => {
    if (!isHost) return;
    if (delta > 0) soundEffects.playSuccess();
    else soundEffects.playBuzzer();
    await multiplayerService.awardPoints(roomCode, targetId, delta);
  };

  const handleReveal = async () => {
    if (!isHost) return;
    soundEffects.playSuccess();
    fireConfetti({ particleCount: 40, spread: 65, origin: { y: 0.6 }, colors: ['#FF4DA6', '#A855F7', '#06B6D4'] });
    await multiplayerService.revealResults(roomCode);
  };

  const handleGuestVote = async (voteValue: string | number) => {
    soundEffects.playVoteSubmit();
    setHasVotedThisRound(true);
    await multiplayerService.submitVote(roomCode, playerId, voteValue);
    showToast('Response submitted!', 'success');
  };

  const handleGuestAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestAnswer.trim()) return;
    soundEffects.playVoteSubmit();
    setHasVotedThisRound(true);
    await multiplayerService.submitAnswer(roomCode, playerId, guestAnswer.trim());
    showToast('Secret sent!', 'success');
  };

  const handleReaction = async (emoji: string) => {
    soundEffects.playClick();
    await multiplayerService.sendReaction(roomCode, emoji, playerName || 'Player');
  };

  const handleAwardPoint = async (targetId: string) => {
    if (!isHost) return;
    soundEffects.playClick();
    await multiplayerService.awardPoints(roomCode, targetId, 10);
  };

  const handleKick = async (targetId: string) => {
    if (!isHost) return;
    soundEffects.playClick();
    await multiplayerService.kickPlayer(roomCode, targetId);
    showToast('Player removed', 'info');
  };

  if (
    room &&
    !isAgeConfirmed &&
    (partyRequiresAdultConfirmation(room.config) || (room.currentPrompt && requiresAdultConfirmation(room.currentPrompt.category)))
  ) {
    return <AgeConfirmationModal isOpen onConfirm={confirmAge} onCancel={handleLeave} />;
  }

  // Create / Join Screen
  if (!roomCode || !playerId) {
    return (
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col justify-between animate-fade-in">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold uppercase text-white tracking-tight mb-3">
            Live Party Rooms
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed">
            Cast the host screen to a TV or call while every friend votes privately from their own phone using a 5-character room code or QR scan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto w-full mb-8">
          {/* Host */}
          <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-brand-pink/40 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-brand-pink/20 border border-brand-pink/40 flex items-center justify-center text-brand-pink mb-5">
                <Crown className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-extrabold uppercase text-white mb-2">Host a Room</h2>
              <p className="text-xs sm:text-sm text-zinc-300 mb-5">
                Control rounds, customize categories, reveal votes, and award points.
              </p>
              <ul className="space-y-2 mb-6 text-xs text-zinc-200">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" />All {TOTAL_GAMES} party games included</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" />Private phone voting &amp; synced emoji bursts</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" />Instant offline-ready QR code invite</li>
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
              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-sm shadow-neon-pink flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <span>Create Room</span>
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
                Enter the 5-character code from your host to jump right in.
              </p>
              <ul className="space-y-2 mb-6 text-xs text-zinc-200">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-300 shrink-0" />Vote secretly on your own screen</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-300 shrink-0" />No account or app download required</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-300 shrink-0" />Auto-reconnects if you refresh</li>
              </ul>
            </div>

            <form onSubmit={handleJoinRoom} className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 block mb-1.5">5-Character Room Code</span>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="JINX8"
                  maxLength={6}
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
                className="w-full py-3.5 rounded-2xl border border-white/20 hover:border-white/40 bg-white/[0.06] hover:bg-white/[0.12] text-white font-extrabold text-sm active:scale-95 transition-all"
              >
                Join Room
              </button>
            </form>
          </div>
        </div>

        <div className="text-center">
          <button type="button" onClick={onExit} className="text-xs font-semibold text-zinc-300 hover:text-white">
            ← Return to Home
          </button>
        </div>
      </div>
    );
  }

  const activeGameId = currentPrompt?.originGameId || room?.currentGameId || 'truth-or-dare';
  const activeMetadata = GAMES_CONFIG[activeGameId] || GAMES_CONFIG['truth-or-dare'];

  // LOBBY
  if (!room || room.status === 'lobby') {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6 animate-fade-in">
        <div className="w-full flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="px-3.5 py-1.5 rounded-full bg-brand-pink/15 border border-brand-pink/40 text-xs font-bold text-pink-200">
              Lobby
            </span>
            {room && (isHost ? (
              <button
                type="button"
                onClick={() => handleToggleRoomPlayMode(room.playMode === 'online' ? 'in-person' : 'online')}
                className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full border ${
                  room.playMode === 'online' ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200' : 'bg-brand-pink/15 border-brand-pink/50 text-pink-200'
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
            ))}
          </div>

          <button
            type="button"
            onClick={handleLeave}
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-zinc-200 hover:text-white flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Leave</span>
          </button>
        </div>

        {/* Code Banner */}
        <div className="w-full py-8 rounded-3xl glass-panel border border-brand-pink/35 flex flex-col items-center text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
            Join at <span className="text-white font-semibold">{SITE_HOST}</span>
          </span>
          <h2 className="text-5xl sm:text-7xl font-extrabold text-brand-pink font-mono tracking-widest">
            {roomCode}
          </h2>
          <div className="flex items-center justify-center gap-3 mt-5 flex-wrap">
            <button
              type="button"
              onClick={handleCopyLink}
              className="py-2.5 px-5 rounded-xl bg-white/10 border border-white/20 text-sm font-bold text-white flex items-center gap-2"
            >
              {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{isCopied ? 'Copied!' : 'Copy Invite Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQRModal(true)}
              className="py-2.5 px-5 rounded-xl bg-purple-950/70 border border-purple-400/50 text-sm font-bold text-purple-100 flex items-center gap-2"
            >
              <QrCode className="w-4 h-4" />
              <span>QR Code</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Players */}
          <div className="lg:col-span-7 p-6 rounded-3xl glass-panel border border-white/10">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
              <span className="text-sm font-extrabold uppercase text-white flex items-center gap-2 tabular-nums">
                <Users className="w-4 h-4 text-brand-pink" /> Connected Players ({players.length})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {players.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3.5 rounded-2xl border border-white/10 bg-white/[0.03]">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-brand-pink text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        <span className="text-sm font-bold text-white truncate">{p.name}</span>
                      </div>
                      <span className="text-[11px] text-zinc-300">{p.isHost ? 'Host' : 'Player'}</span>
                    </div>
                  </div>
                  {isHost && !p.isHost && (
                    <button
                      type="button"
                      onClick={() => handleKick(p.id)}
                      aria-label={`Remove ${p.name}`}
                      className="text-zinc-300 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-950/40"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Room Config */}
          <div className="lg:col-span-5 p-6 rounded-3xl glass-panel border border-white/10 space-y-4">
            <h3 className="text-sm font-extrabold uppercase text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-300" /> Room Settings
            </h3>

            <div>
              <span className="text-xs font-semibold text-zinc-300 block mb-2">Categories</span>
              <div className="flex flex-wrap gap-1.5">
                {ROOM_CATEGORIES.map((cat) => {
                  const selected = room?.config?.categories?.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      disabled={!isHost}
                      onClick={() => handleToggleRoomCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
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

            <div className="space-y-2 text-xs pt-2 border-t border-white/10">
              <div className="flex justify-between"><span className="text-zinc-300">Games in Rotation</span><span className="font-bold text-white tabular-nums">{room?.config?.selectedGames?.length || TOTAL_GAMES}</span></div>
              <div className="flex justify-between"><span className="text-zinc-300">Round Timer</span><span className="font-bold text-purple-300 tabular-nums">{room?.config?.timerSeconds || 0}s</span></div>
            </div>
          </div>
        </div>

        {isHost ? (
          <button
            type="button"
            onClick={handleStartGame}
            disabled={players.length < 1}
            className="w-full py-4 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-base shadow-neon-pink flex items-center justify-center gap-2.5 active:scale-95 transition-all"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>Start Room ({players.length} Connected)</span>
          </button>
        ) : (
          <div className="w-full py-4 px-6 rounded-2xl bg-white/[0.04] border border-white/10 text-center text-sm font-semibold text-zinc-200">
            Waiting for <span className="text-white font-bold">{room?.hostName || 'host'}</span> to start the game…
          </div>
        )}

        <Modal isOpen={showQRModal} onClose={() => setShowQRModal(false)} title={`Join Room ${roomCode}`} maxWidthClass="max-w-xs" borderClass="border-brand-pink/40">
          <div className="text-center">
            <div className="w-52 h-52 mx-auto rounded-2xl bg-white p-2 flex items-center justify-center shadow-lg">
              <QRCodeImage value={roomUrl} size={192} alt={`QR code to join room ${roomCode}`} />
            </div>
            <p className="text-xs text-zinc-300 mt-4">Point any phone camera to join with no login required.</p>
          </div>
        </Modal>
      </div>
    );
  }

  // ACTIVE MULTIPLAYER GAME
  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-5 relative animate-fade-in">
      {/* Floating Synced Reactions Overlay */}
      <div aria-hidden="true" className="pointer-events-none fixed bottom-24 right-6 z-40 flex flex-col items-end gap-2">
        {reactions.slice(-5).map((r) => (
          <div key={r.id} className="animate-reaction-float px-3 py-1 rounded-full bg-black/75 border border-white/15 text-sm flex items-center gap-1.5">
            <span className="text-lg">{r.emoji}</span>
            <span className="text-[11px] font-semibold text-zinc-200">{r.senderName}</span>
          </div>
        ))}
      </div>

      {/* Top Bar */}
      <div className="w-full flex items-center justify-between text-xs sm:text-sm text-zinc-300 pb-3 border-b border-white/10 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-pink-200 font-bold bg-brand-pink/15 px-3 py-1 rounded-full border border-brand-pink/40">
            {roomCode}
          </span>
          <span className="font-bold text-white bg-white/10 px-3 py-1 rounded-full tabular-nums">
            Round {room.currentRound}
          </span>
          {secondsLeft !== null && (
            <span className={`font-bold px-3 py-1 rounded-full flex items-center gap-1 tabular-nums ${secondsLeft <= 5 ? 'bg-rose-950 text-rose-200 border border-rose-500/50' : 'bg-zinc-900 text-zinc-200 border border-white/15'}`}>
              <Clock className="w-3.5 h-3.5" /> {secondsLeft}s
            </span>
          )}
        </div>

        <div
          className="px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider border"
          style={{
            borderColor: `${activeMetadata.themeColor}50`,
            backgroundColor: `${activeMetadata.themeColor}18`,
            color: activeMetadata.themeColor,
          }}
        >
          {activeMetadata.title}
        </div>

        <button type="button" onClick={handleLeave} className="hover:text-white flex items-center gap-1.5 font-semibold">
          <LogOut className="w-4 h-4" /> <span>Leave</span>
        </button>
      </div>

      {/* Main Card */}
      {(() => {
        const isTodChoosing = activeGameId === 'truth-or-dare' && room.todPhase === 'choosing';
        const formattedPrompt = currentPrompt
          ? formatPromptText(currentPrompt.text, {
              players: players.map((p) => p.name),
              activePlayer: players[(room.currentRound - 1) % Math.max(players.length, 1)]?.name || null,
              playMode: room.playMode || playMode,
              seed: `${room.currentRound}-${currentPrompt.id}`,
            })
          : '';
        const promptFontClass = getDynamicPromptFontClass(formattedPrompt, 'hero');
        const activeTurnPlayer = players.length > 0 ? players[(room.currentRound - 1) % players.length] : null;
        return (
      <div
        className="w-full min-h-[280px] sm:min-h-[350px] p-6 sm:p-12 rounded-3xl glass-panel border text-center flex flex-col justify-between items-center card-flip-in"
        style={{ borderColor: `${activeMetadata.themeColor}50` }}
      >
        {isTodChoosing ? (
          <div className="my-4 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-pink/20 border border-brand-pink/50 text-pink-200 text-xs font-bold uppercase">
              <Sparkles className="w-3.5 h-3.5" /> Room Vote
            </span>
            <h3 className="text-2xl sm:text-4xl font-extrabold text-white">
              {activeTurnPlayer ? `Vote for ${activeTurnPlayer.name}:` : 'Vote for the next player:'}
            </h3>
            <p className="text-sm text-zinc-300">
              Pick <strong className="text-pink-300">Truth</strong>, <strong className="text-purple-300">Dare</strong>, or <strong className="text-amber-300">Double Dare</strong> on your phone!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs font-bold tabular-nums">
              <span className="px-3 py-1 rounded-full bg-brand-pink/20 border border-brand-pink/40 text-pink-200">
                Truth: {players.filter((p) => p.currentVote === 'Truth').length}
              </span>
              <span className="px-3 py-1 rounded-full bg-brand-violet/20 border border-brand-violet/40 text-purple-200">
                Dare: {players.filter((p) => p.currentVote === 'Dare').length}
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-950/60 border border-amber-400/50 text-amber-200">
                Double Dare: {players.filter((p) => p.currentVote === 'Double Dare').length}
              </span>
            </div>
          </div>
        ) : (
          <>
            {activeGameId === 'truth-or-dare' && room.todChoice && (
              <span className={`px-4 py-1 rounded-full text-xs font-extrabold uppercase border flex items-center gap-1.5 ${
                room.todChoice === 'double-dare'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : room.todChoice === 'dare'
                  ? 'bg-brand-violet/20 border-brand-violet/60 text-purple-200'
                  : 'bg-brand-pink/20 border-brand-pink/60 text-pink-200'
              }`}>
                {room.todChoice === 'double-dare' ? <Zap className="w-3.5 h-3.5" /> : room.todChoice === 'dare' ? <Flame className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                {room.todChoice === 'double-dare' ? 'Double Dare (+4)' : room.todChoice === 'dare' ? 'Dare (+2)' : 'Truth (+1)'}
              </span>
            )}
            <p className={`${promptFontClass} font-extrabold text-white leading-snug my-5 max-w-4xl`}>
              {currentPrompt ? `"${formattedPrompt}"` : 'Waiting for next round…'}
            </p>
            {currentPrompt && <AdminPromptControls prompt={currentPrompt} />}
          </>
        )}

        {/* Revealed Results */}
        {room.revealResults ? (
          <div className="animate-scale-in w-full max-w-3xl p-5 sm:p-6 rounded-2xl bg-black/75 border border-brand-pink/35 my-4 text-left">
            <div className="flex items-center justify-between gap-2 mb-4 pb-2 border-b border-white/10">
              <span className="text-xs font-bold uppercase text-pink-200 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" /> Room Results
              </span>
              <span className="text-xs text-zinc-300 tabular-nums">
                {players.filter((p) => !!p.currentVote || !!p.currentAnswer).length} / {players.length} responded
              </span>
            </div>

            {(() => {
              const counts: Record<string, number> = {};
              players.forEach((p) => {
                if (p.currentVote) {
                  const key = String(p.currentVote);
                  counts[key] = (counts[key] || 0) + 1;
                }
              });
              const total = Object.values(counts).reduce((a, b) => a + b, 0);
              const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);

              return (
                <div className="space-y-3">
                  {sorted.map(([option, count]) => {
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    return (
                      <div key={option} className="space-y-1">
                        <div className="flex justify-between text-xs text-white font-bold tabular-nums">
                          <span>{option}</span>
                          <span>{count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full rounded-full bg-brand-pink transition-all duration-700" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}

                  {players.some((p) => p.currentAnswer) && (
                    <div className="pt-3 border-t border-white/10 space-y-2">
                      <span className="text-xs font-bold text-purple-200 block">Anonymous Responses:</span>
                      {players.filter((p) => p.currentAnswer).map((p) => (
                        <div key={p.id} className="p-3 rounded-xl bg-purple-950/35 border border-purple-500/35 text-sm text-white italic">
                          &ldquo;{p.currentAnswer}&rdquo;
                        </div>
                      ))}
                    </div>
                  )}

                  {total === 0 && !players.some((p) => p.currentAnswer) && (
                    <p className="text-xs text-zinc-300 text-center py-2">No responses submitted this round.</p>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          <p className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            {hasVotedThisRound ? 'Response locked — waiting for host reveal' : 'Submit your choice privately below'}
          </p>
        )}
      </div>
        );
      })()}

      {/* Synced Live Reaction Bar */}
      <div className="flex items-center justify-center gap-2 flex-wrap">
        <span className="text-xs text-zinc-300 font-semibold mr-1">React:</span>
        {REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => handleReaction(emoji)}
            aria-label={`Send ${emoji} reaction`}
            className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-base active:scale-125 transition-all"
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Game-Specific Guest Input Controls */}
      {!room.revealResults && (
        <div className="w-full flex flex-col items-center gap-3">
          {hasVotedThisRound ? (
            <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/45 text-emerald-200 text-sm font-bold flex items-center gap-2">
              <Check className="w-5 h-5" />
              <span>Submitted! Waiting for reveal…</span>
            </div>
          ) : (
            <div className="w-full max-w-2xl">
              {activeGameId === 'truth-or-dare' && room.todPhase === 'choosing' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button type="button" onClick={() => handleGuestVote('Truth')} className="p-4 rounded-2xl bg-brand-pink/20 border border-brand-pink/60 hover:bg-brand-pink/30 text-pink-100 font-extrabold text-sm flex flex-col items-center gap-1">
                    <Sparkles className="w-5 h-5 text-brand-pink" />
                    <span>Truth (+1)</span>
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Dare')} className="p-4 rounded-2xl bg-brand-violet/20 border border-brand-violet/60 hover:bg-brand-violet/30 text-purple-100 font-extrabold text-sm flex flex-col items-center gap-1">
                    <Flame className="w-5 h-5 text-purple-300" />
                    <span>Dare (+2)</span>
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Double Dare')} className="p-4 rounded-2xl bg-amber-950/60 border border-amber-400/60 hover:bg-amber-900/70 text-amber-100 font-extrabold text-sm flex flex-col items-center gap-1">
                    <Zap className="w-5 h-5 text-amber-300" />
                    <span>Double Dare (+4)</span>
                  </button>
                </div>
              ) : activeGameId === 'would-you-rather' && currentPrompt?.optionA && currentPrompt?.optionB ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button type="button" onClick={() => handleGuestVote(currentPrompt.optionA!)} className="p-4 rounded-2xl bg-cyan-950/50 border border-cyan-500/50 hover:bg-cyan-900/60 text-cyan-100 font-bold text-sm">
                    A: {currentPrompt.optionA}
                  </button>
                  <button type="button" onClick={() => handleGuestVote(currentPrompt.optionB!)} className="p-4 rounded-2xl bg-pink-950/50 border border-pink-500/50 hover:bg-pink-900/60 text-pink-100 font-bold text-sm">
                    B: {currentPrompt.optionB}
                  </button>
                </div>
              ) : activeGameId === 'hot-takes' ? (
                <div className="flex gap-3 justify-center">
                  <button type="button" onClick={() => handleGuestVote('Agree')} className="flex-1 max-w-[200px] py-3.5 rounded-2xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2">
                    <ThumbsUp className="w-4 h-4" /> Agree
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Disagree')} className="flex-1 max-w-[200px] py-3.5 rounded-2xl bg-red-600 text-white font-bold text-sm flex items-center justify-center gap-2">
                    <ThumbsDown className="w-4 h-4" /> Disagree
                  </button>
                </div>
              ) : activeGameId === 'red-flag-green-flag' ? (
                <div className="flex flex-wrap gap-2.5 justify-center">
                  <button type="button" onClick={() => handleGuestVote('Red Flag')} className="flex-1 min-w-[110px] py-3.5 rounded-2xl bg-red-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5">
                    <Flag className="w-4 h-4 fill-current" /> Red Flag
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Green Flag')} className="flex-1 min-w-[110px] py-3.5 rounded-2xl bg-emerald-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5">
                    <Flag className="w-4 h-4 fill-current" /> Green Flag
                  </button>
                  <button type="button" onClick={() => handleGuestVote('It Depends')} className="flex-1 min-w-[110px] py-3.5 rounded-2xl bg-amber-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5">
                    <HelpCircle className="w-4 h-4" /> It Depends
                  </button>
                </div>
              ) : (activeGameId === 'most-likely-to' || activeGameId === 'point-and-drink') && players.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {players.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleGuestVote(p.name)}
                      className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/15 hover:border-brand-pink text-white font-bold text-sm"
                    >
                      {p.name}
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
                    placeholder="Type your anonymous confession…"
                    className="flex-1 bg-black/60 border border-white/15 rounded-2xl px-4 py-3.5 text-sm text-white placeholder-zinc-400"
                  />
                  <button type="submit" className="px-5 py-3.5 rounded-2xl bg-brand-violet text-white font-bold text-sm">Send</button>
                </form>
              ) : (
                <div className="flex gap-3 justify-center flex-wrap">
                  <button type="button" onClick={() => handleGuestVote('Completed')} className="px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm">
                    Completed
                  </button>
                  <button type="button" onClick={() => handleGuestVote('Penalty / Skip')} className="px-7 py-3.5 rounded-2xl border border-white/20 text-zinc-200 hover:text-white font-bold text-sm">
                    Penalty / Skip
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Host Panel with Live Scoreboard + Award Points */}
      {isHost && (
        <div className="w-full p-5 rounded-3xl glass-panel border border-brand-pink/35 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs font-extrabold uppercase text-pink-200 flex items-center gap-1.5">
              <Crown className="w-4 h-4" /> Host Panel
            </span>
            <div className="flex flex-wrap gap-2">
              {activeGameId === 'truth-or-dare' && room.todPhase === 'choosing' ? (
                <>
                  <button type="button" onClick={() => handleActivateTodChoice()} className="px-5 py-2.5 rounded-xl bg-brand-pink hover:bg-pink-500 text-white text-xs sm:text-sm font-extrabold">
                    Draw Winning Choice
                  </button>
                  <button type="button" onClick={() => handleActivateTodChoice('truth')} className="px-3.5 py-2 rounded-xl bg-brand-pink/20 border border-brand-pink/50 text-pink-100 text-xs font-bold">
                    Truth
                  </button>
                  <button type="button" onClick={() => handleActivateTodChoice('dare')} className="px-3.5 py-2 rounded-xl bg-brand-violet/20 border border-brand-violet/50 text-purple-100 text-xs font-bold">
                    Dare
                  </button>
                  <button type="button" onClick={() => handleActivateTodChoice('double-dare')} className="px-3.5 py-2 rounded-xl bg-amber-950/60 border border-amber-400/50 text-amber-100 text-xs font-bold">
                    Double Dare
                  </button>
                </>
              ) : (
                <>
                  {activeGameId === 'truth-or-dare' && players.length > 0 && (() => {
                    const targetPlayer = players[(room.currentRound - 1) % players.length];
                    const winPts = room.todChoice === 'double-dare' ? 4 : room.todChoice === 'dare' ? 2 : 1;
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAwardOutcomePoints(targetPlayer.id, winPts)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Did It! (+{winPts})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAwardOutcomePoints(targetPlayer.id, -1)}
                          className="px-4 py-2 rounded-xl bg-amber-950 border border-amber-500/50 text-amber-200 text-xs font-bold flex items-center gap-1"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" /> Chickened Out (-1)
                        </button>
                      </>
                    );
                  })()}
                  {!room.revealResults ? (
                    <button type="button" onClick={handleReveal} className="px-6 py-2.5 rounded-xl bg-brand-violet hover:bg-purple-500 text-white text-xs sm:text-sm font-extrabold">
                      Reveal Votes
                    </button>
                  ) : (
                    <button type="button" onClick={handleNextRound} className="px-6 py-2.5 rounded-xl bg-brand-pink hover:bg-pink-500 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5">
                      <span>Next Round</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {players.map((p) => (
              <div key={p.id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/10 text-xs tabular-nums">
                <span className="font-bold text-white">{p.name}</span>
                <span className="text-pink-300 font-extrabold">{p.score} pts</span>
                <button
                  type="button"
                  onClick={() => handleAwardPoint(p.id)}
                  aria-label={`Award 10 points to ${p.name}`}
                  className="p-1 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-900"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
