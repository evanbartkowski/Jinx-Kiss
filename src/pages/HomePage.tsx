import React, { useState } from 'react';
import { GAMES_CONFIG } from '../data/gamesConfig';
import { GameId, GameMetadata } from '../types/game';
import { CustomDeck } from '../types/deck';
import { CommunityDecksSection } from '../components/decks/CommunityDecksSection';
import { GameSession, sessionService } from '../services/sessionService';
import { soundEffects } from '../utils/audio';
import { useGameSettings } from '../context/GameSettingsContext';
import {
  Flame,
  Sparkles,
  SplitSquareVertical,
  Zap,
  Disc3,
  Flag,
  Wine,
  Crosshair,
  Users,
  EyeOff,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Shuffle,
  Globe,
  Play,
  History,
} from 'lucide-react';

interface HomePageProps {
  onSelectGame: (gameId: GameId) => void;
  onPlayDeck: (deck: CustomDeck) => void;
  onStartPartyMode?: () => void;
  onOpenMultiplayer?: () => void;
  onQuickPlay?: () => void;
  onResumeSession?: (session: GameSession) => void;
  onOpenHistory?: () => void;
}

const GAME_GROUPS: { title: string; subtitle: string; ids: GameId[] }[] = [
  {
    title: 'Party Classics',
    subtitle: 'Instant favorites every crowd knows in five seconds.',
    ids: ['truth-or-dare', 'never-have-i-ever', 'would-you-rather', 'truth-or-sip'],
  },
  {
    title: 'Group Callouts & Secrets',
    subtitle: 'Point fingers, drop anonymous confessions, and take the chair.',
    ids: ['point-and-drink', 'most-likely-to', 'confessions', 'hot-seat'],
  },
  {
    title: 'Debate, Fate & Chaos',
    subtitle: 'Argue boldly, spin the wheel, or mash every mode together.',
    ids: ['hot-takes', 'red-flag-green-flag', 'dare-roulette', 'chaos-mix'],
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  onSelectGame,
  onPlayDeck,
  onStartPartyMode,
  onOpenMultiplayer,
  onQuickPlay,
  onResumeSession,
  onOpenHistory,
}) => {
  const { playMode, setSelectedCategory } = useGameSettings();
  const isOnline = playMode === 'online';
  const [showCommunityDecks, setShowCommunityDecks] = useState(false);
  const [activeSession] = useState<GameSession | null>(() => sessionService.getActiveSession());

  const handleGameClick = (gameId: GameId) => {
    soundEffects.playGameSelect(gameId);
    onSelectGame(gameId);
  };

  const handleVibePreset = (gameId: GameId, category: 'easy' | 'couples' | 'extreme') => {
    soundEffects.playGameSelect(gameId);
    setSelectedCategory(category);
    onSelectGame(gameId);
  };

  const getIcon = (name: string, color: string) => {
    const props = { className: 'w-5 h-5 sm:w-6 sm:h-6', style: { color } };
    switch (name) {
      case 'Flame': return <Flame {...props} />;
      case 'Sparkles': return <Sparkles {...props} />;
      case 'SplitSquareVertical': return <SplitSquareVertical {...props} />;
      case 'Zap': return <Zap {...props} />;
      case 'Disc3': return <Disc3 {...props} />;
      case 'Flag': return <Flag {...props} />;
      case 'Wine': return <Wine {...props} />;
      case 'Crosshair': return <Crosshair {...props} />;
      case 'Users': return <Users {...props} />;
      case 'EyeOff': return <EyeOff {...props} />;
      case 'Shuffle': return <Shuffle {...props} />;
      default: return <Sparkles {...props} />;
    }
  };

  const renderGameCard = (game: GameMetadata) => {
    const isRedFlag = game.id === 'red-flag-green-flag';
    const isChaosMix = game.id === 'chaos-mix';

    return (
      <button
        type="button"
        key={game.id}
        onClick={() => handleGameClick(game.id)}
        className="text-left w-full min-w-0 group relative rounded-2xl sm:rounded-3xl glass-panel p-4 sm:p-6 min-h-[168px] sm:min-h-[220px] flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:border-white/25 active:scale-[0.98]"
        style={{
          borderColor: isRedFlag ? 'rgba(239,68,68,0.35)' : isChaosMix ? 'rgba(217,70,239,0.4)' : `${game.themeColor}2E`,
        }}
      >
        <div className="w-full">
          <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
            {isRedFlag ? (
              <div className="h-10 sm:h-12 px-2.5 rounded-xl flex items-center gap-1.5 border border-white/15 bg-zinc-900/90 shrink-0">
                <Flag className="w-4 h-4 text-red-500 fill-red-500/35" />
                <div className="w-px h-4 bg-white/20" />
                <Flag className="w-4 h-4 text-emerald-400 fill-emerald-400/35" />
              </div>
            ) : (
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center border shrink-0 transition-transform duration-200 group-hover:scale-105"
                style={{
                  backgroundColor: `${game.themeColor}18`,
                  borderColor: `${game.themeColor}45`,
                }}
              >
                {getIcon(game.iconName, game.themeColor)}
              </div>
            )}

            <div
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 shrink-0"
              style={{ backgroundColor: `${game.themeColor}20`, color: game.themeColor }}
            >
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          <h3
            className="text-sm sm:text-lg font-extrabold tracking-tight leading-snug"
            style={{ color: isRedFlag ? '#f4f4f5' : game.themeColor }}
          >
            {isRedFlag ? (
              <>
                <span className="text-red-400">Red Flag</span>
                <span className="text-zinc-400"> / </span>
                <span className="text-emerald-400">Green Flag</span>
              </>
            ) : (
              game.title
            )}
          </h3>

          <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed line-clamp-2">
            {game.tagline}
          </p>
        </div>
      </button>
    );
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto flex flex-col items-center pb-14 pt-6 sm:pt-10 px-4 sm:px-6 lg:px-8 gap-10">
      {/* Focused Hero */}
      <section className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08] text-balance">
            {isOnline ? 'Game night, no matter the distance.' : 'Start a party night in ten seconds.'}
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 mt-3 max-w-xl leading-relaxed">
            {isOnline
              ? 'Twelve card games written for Discord, FaceTime, and live multiplayer phone rooms. No downloads or accounts required.'
              : 'Twelve social card games with 2,600+ prompts for couches, road trips, dates, and live phone rooms. Free, instant, zero sign-up.'}
          </p>

          {/* 1-tap Vibe Presets */}
          <div className="flex flex-wrap items-center gap-2 mt-5">
            <span className="text-xs font-semibold text-zinc-400 mr-1">Jump right in:</span>
            <button
              type="button"
              onClick={() => handleVibePreset('never-have-i-ever', 'easy')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/60 transition-colors"
            >
              Icebreaker
            </button>
            <button
              type="button"
              onClick={() => handleVibePreset('truth-or-dare', 'couples')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-pink-950/60 border border-pink-500/40 text-pink-200 hover:bg-pink-900/60 transition-colors"
            >
              Date Night
            </button>
            <button
              type="button"
              onClick={() => handleVibePreset('chaos-mix', 'extreme')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-red-950/60 border border-red-500/40 text-red-200 hover:bg-red-900/60 transition-colors"
            >
              Game Night Chaos
            </button>
            <button
              type="button"
              onClick={() => handleVibePreset('most-likely-to', 'easy')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-950/60 border border-amber-500/40 text-amber-200 hover:bg-amber-900/60 transition-colors"
            >
              Family Clean
            </button>
          </div>
        </div>

        {/* Primary Action Cluster */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
          {onQuickPlay && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onQuickPlay();
              }}
              className={`px-6 py-3.5 rounded-2xl text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 whitespace-nowrap ${
                isOnline ? 'bg-cyan-600 hover:bg-cyan-500 shadow-neon-cyan' : 'bg-brand-pink hover:bg-pink-500 shadow-neon-pink'
              }`}
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Quick Play</span>
            </button>
          )}
          {onOpenMultiplayer && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onOpenMultiplayer();
              }}
              className="px-5 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 whitespace-nowrap"
            >
              <Users className="w-4 h-4 text-purple-300" />
              <span>Host Live Room</span>
            </button>
          )}
        </div>
      </section>

      {/* Active Session Resume Strip */}
      {activeSession && onResumeSession && (
        <section className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl glass-panel border border-brand-violet/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-violet/20 border border-brand-violet/40 flex items-center justify-center text-purple-200 shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                Resume {activeSession.name}
              </p>
              <p className="text-xs text-zinc-300">
                {GAMES_CONFIG[activeSession.gameId]?.title || activeSession.gameId} · {activeSession.category} · Round {activeSession.currentRound}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            {onOpenHistory && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="px-3.5 py-2 rounded-xl border border-white/15 text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10"
              >
                All Saves
              </button>
            )}
            <button
              type="button"
              onClick={() => onResumeSession(activeSession)}
              className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-brand-violet hover:bg-purple-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Resume</span>
            </button>
          </div>
        </section>
      )}

      {/* Grouped Game Shelves */}
      <div className="w-full space-y-10">
        {GAME_GROUPS.map((group) => (
          <section key={group.title} className="w-full">
            <div className="mb-4">
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                {group.title}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 mt-1">{group.subtitle}</p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {group.ids.map((id) => renderGameCard(GAMES_CONFIG[id]))}
            </div>
          </section>
        ))}
      </div>

      {/* Party Mode Spotlight (accessible real button) */}
      {onStartPartyMode && (
        <button
          type="button"
          onClick={onStartPartyMode}
          className={`w-full text-left p-6 sm:p-8 rounded-3xl glass-panel border cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-5 transition-all duration-200 hover:border-white/30 active:scale-[0.995] ${
            isOnline ? 'border-cyan-500/40' : 'border-brand-pink/40'
          }`}
        >
          <div className="flex items-start sm:items-center gap-4">
            <div
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                isOnline
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                  : 'bg-brand-pink/20 border-brand-pink/50 text-brand-pink'
              }`}
            >
              <Flame className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div>
              <h3 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                {isOnline ? 'Custom Online Party Mode' : 'Custom Party Mode with Chaos Wheel'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl mt-1 leading-relaxed">
                Pick your exact games, players, turn timer, progressive heat ladder, Chaos Wheel, and secret missions.
              </p>
            </div>
          </div>

          <span
            className={`px-6 py-3 rounded-2xl text-white font-extrabold text-sm flex items-center gap-2 shrink-0 ${
              isOnline ? 'bg-cyan-600 shadow-neon-cyan' : 'bg-brand-pink shadow-neon-pink'
            }`}
          >
            <span>Configure &amp; Start</span>
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      )}

      {/* Community Decks Collapsible Section */}
      <div className="w-full">
        <button
          type="button"
          onClick={() => setShowCommunityDecks(!showCommunityDecks)}
          aria-expanded={showCommunityDecks}
          className={`w-full text-left p-6 sm:p-8 rounded-3xl glass-panel border cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-5 transition-all duration-200 active:scale-[0.995] ${
            isOnline
              ? 'border-purple-400/50 hover:border-purple-300/80 shadow-[0_0_24px_rgba(168,85,247,0.16)]'
              : 'border-violet-400/55 hover:border-violet-300/80 shadow-[0_0_24px_rgba(139,92,246,0.18)]'
          }`}
        >
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                isOnline
                  ? 'bg-purple-500/20 border-purple-400/50 text-purple-300'
                  : 'bg-brand-violet/20 border-violet-400/50 text-violet-300'
              }`}
            >
              {isOnline ? <Globe className="w-6 h-6 sm:w-7 sm:h-7" /> : <Sparkles className="w-6 h-6 sm:w-7 sm:h-7" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                {isOnline ? 'Community Decks (Online)' : 'Community Decks & Custom Creations'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl mt-1 leading-relaxed">
                {showCommunityDecks
                  ? 'Collapse player-crafted decks and custom packs.'
                  : 'Browse, filter, and play decks built by other crews or launch your own.'}
              </p>
            </div>
          </div>

          <span className="px-6 py-3 rounded-2xl bg-brand-violet hover:bg-purple-500 text-white font-extrabold text-sm flex items-center gap-2 shrink-0 shadow-neon-violet transition-colors">
            <span>{showCommunityDecks ? 'Hide Decks' : 'Browse Decks'}</span>
            {showCommunityDecks ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showCommunityDecks && (
          <div className="mt-4 animate-fade-in">
            <CommunityDecksSection onPlayDeck={onPlayDeck} />
          </div>
        )}
      </div>
    </div>
  );
};
