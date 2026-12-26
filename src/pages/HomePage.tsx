import React, { useState } from 'react';
import { GAMES_CONFIG } from '../data/gamesConfig';
import { GameId } from '../types/game';
import { CustomDeck } from '../types/deck';
import { CommunityDecksSection } from '../components/decks/CommunityDecksSection';
import { GameSession } from '../services/sessionService';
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

export const HomePage: React.FC<HomePageProps> = ({
  onSelectGame,
  onPlayDeck,
  onStartPartyMode,
}) => {
  const { playMode } = useGameSettings();
  const isOnline = playMode === 'online';
  const [showCommunityDecks, setShowCommunityDecks] = useState(false);

  const handleGameClick = (gameId: GameId) => {
    soundEffects.playGameSelect(gameId);
    onSelectGame(gameId);
  };

  const getIcon = (name: string, color: string) => {
    const props = { className: 'w-5 h-5 sm:w-8 sm:h-8', style: { color } };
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

  const gameList = Object.values(GAMES_CONFIG);

  return (
    <div className="w-full flex flex-col items-center pb-12 pt-4 sm:pt-6">
      {/* Responsive Grid of 12 Game Cards */}
      <div className="w-full px-4 sm:px-8 xl:px-12">
        {/* High-Tech Arcade Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-5 sm:mb-8 pb-4 border-b border-white/[0.08] gap-3">
          <div className="flex items-center gap-3">
            <div className={`flex items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-2xl border shrink-0 transition-all ${
              isOnline
                ? 'bg-gradient-to-tr from-cyan-500/25 via-blue-600/20 to-purple-600/20 border-cyan-400/50 shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                : 'bg-gradient-to-tr from-brand-pink/20 via-purple-600/20 to-cyan-500/20 border-brand-pink/40 shadow-neon-pink/30'
            }`}>
              {isOnline ? (
                <Globe className="w-5 h-5 sm:w-7 sm:h-7 text-cyan-400 animate-pulse" />
              ) : (
                <Sparkles className="w-5 h-5 sm:w-7 sm:h-7 text-brand-pink animate-pulse" />
              )}
            </div>
            <div>
              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-white flex items-center gap-2 flex-wrap">
                {isOnline ? (
                  <>
                    <span>Browse All Games</span>
                    <span className="text-cyan-400 font-extrabold text-xl sm:text-3xl lg:text-4xl drop-shadow-[0_0_15px_rgba(6,182,212,0.6)]">
                      (Online)
                    </span>
                  </>
                ) : (
                  <>
                    <span>Browse All</span>
                    <span className="text-brand-gradient drop-shadow-[0_0_20px_rgba(255,77,166,0.35)]">Games</span>
                  </>
                )}
              </h2>
            </div>
          </div>

          <div className={`flex items-center gap-2 sm:gap-2.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl border text-[11px] sm:text-xs font-semibold shadow-sm transition-all ${
            isOnline
              ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.2)]'
              : 'bg-white/[0.03] border-white/10 text-zinc-300'
          }`}>
            <span className={`w-2 h-2 rounded-full animate-pulse shrink-0 ${isOnline ? 'bg-cyan-400' : 'bg-emerald-400'}`} />
            <span>{isOnline ? 'Discord, Webcams & Remote Voice' : 'In-Person Parties & Room Play'}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 xl:gap-8">
          {gameList.map((game) => {
            const isRedFlag = game.id === 'red-flag-green-flag';
            const isChaosMix = game.id === 'chaos-mix';

            if (isRedFlag) {
              return (
                <button
                  type="button"
                  key={game.id}
                  onClick={() => handleGameClick(game.id)}
                  className="text-left w-full min-w-0 group relative rounded-2xl sm:rounded-3xl glass-panel p-4 sm:p-7 min-h-[200px] sm:min-h-[300px] flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl active:scale-[0.98] select-none border border-red-500/40 hover:border-emerald-500/60 overflow-hidden"
                  style={{
                    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.14) 0%, rgba(10, 10, 10, 0.78) 50%, rgba(16, 185, 129, 0.14) 100%)',
                    boxShadow: '0 12px 35px -15px rgba(239, 68, 68, 0.35), 0 12px 35px -15px rgba(16, 185, 129, 0.35)',
                  }}
                >
                  {/* Split Background Ambient Glow */}
                  <div className="absolute inset-0 rounded-2xl sm:rounded-3xl opacity-0 group-hover:opacity-25 blur-2xl transition-opacity duration-500 pointer-events-none -z-10 bg-gradient-to-r from-red-600 via-transparent to-emerald-500" />

                  <div className="w-full">
                    {/* Split Icon Container */}
                    <div className="w-14 h-11 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl flex items-center justify-between px-2 sm:px-2.5 mb-3 sm:mb-5 border border-white/20 transition-transform duration-300 group-hover:scale-110 shadow-lg bg-gradient-to-r from-red-950/80 via-zinc-900 to-emerald-950/80 shrink-0">
                      <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 fill-red-500/40" />
                      <div className="w-[1px] h-5 sm:h-6 bg-white/20" />
                      <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 fill-emerald-400/40" />
                    </div>

                    {/* Split Title */}
                    <h3 className="text-[13px] sm:text-xl font-black uppercase tracking-wide leading-tight flex items-center gap-1 flex-wrap">
                      <span className="text-red-500 drop-shadow-[0_0_12px_rgba(239,68,68,0.5)]">Red Flag</span>
                      <span className="text-zinc-500 text-xs sm:text-lg">/</span>
                      <span className="text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]">Green Flag</span>
                    </h3>

                    <p className="text-[11px] sm:text-xs text-zinc-400 font-medium mt-1.5 sm:mt-1 leading-snug sm:leading-relaxed line-clamp-3 sm:line-clamp-none">
                      {game.description}
                    </p>
                  </div>

                  {/* Bottom Play Indicator with Dual Glow */}
                  <div className="w-full mt-3 sm:mt-6 pt-2.5 sm:pt-4 border-t border-white/[0.08] flex items-center justify-between text-[11px] sm:text-xs font-bold text-zinc-300 group-hover:text-white transition-colors">
                    <span className="flex items-center gap-1 sm:gap-1.5 truncate">
                      <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-red-500 shrink-0" />
                      <span className="truncate">Vote Flags</span>
                      <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 shrink-0" />
                    </span>
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1 bg-gradient-to-r from-red-500/25 to-emerald-500/25 text-emerald-300 border border-white/10 shrink-0">
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                </button>
              );
            }

            if (isChaosMix) {
              return (
                <button
                  type="button"
                  key={game.id}
                  onClick={() => handleGameClick(game.id)}
                  className="text-left w-full min-w-0 group relative rounded-2xl sm:rounded-3xl glass-panel p-4 sm:p-7 min-h-[200px] sm:min-h-[300px] flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl active:scale-[0.98] select-none border border-pink-500/40 hover:border-cyan-400/70 overflow-hidden"
                  style={{
                    boxShadow: '0 12px 35px -15px rgba(217, 70, 239, 0.4), 0 12px 35px -15px rgba(6, 182, 212, 0.3)',
                  }}
                >
                  {/* Multicolored Rainbow Ambient Glow */}
                  <div className="absolute inset-0 rounded-2xl sm:rounded-3xl opacity-0 group-hover:opacity-20 blur-2xl transition-opacity duration-500 pointer-events-none -z-10 bg-gradient-to-tr from-pink-500 via-purple-500 via-cyan-400 to-amber-300" />

                  <div className="w-full">
                    {/* Multicolored Icon Container */}
                    <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl flex items-center justify-center mb-3 sm:mb-5 border border-pink-400/50 transition-transform duration-300 group-hover:scale-110 shadow-[0_0_20px_-3px_rgba(236,72,153,0.5)] bg-gradient-to-tr from-pink-950/60 via-purple-950/60 to-cyan-950/60 shrink-0">
                      <Shuffle className="w-5 h-5 sm:w-8 sm:h-8 text-pink-300" />
                    </div>

                    {/* Multicolored Title */}
                    <h3 className="text-[13px] sm:text-xl font-black uppercase tracking-wide leading-tight bg-gradient-to-r from-pink-400 via-purple-300 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                      {game.title}
                    </h3>

                    <p className="text-[11px] sm:text-xs text-zinc-300 font-medium mt-1.5 sm:mt-1 leading-snug sm:leading-relaxed line-clamp-3 sm:line-clamp-none">
                      {game.description}
                    </p>
                  </div>

                  {/* Bottom Play Indicator with Prismatic Accent */}
                  <div className="w-full mt-3 sm:mt-6 pt-2.5 sm:pt-4 border-t border-white/[0.08] flex items-center justify-between text-[11px] sm:text-xs font-bold text-zinc-300 group-hover:text-white transition-colors">
                    <span className="bg-gradient-to-r from-pink-400 to-cyan-300 bg-clip-text text-transparent font-bold truncate">
                      All Games Mixed
                    </span>
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1 bg-gradient-to-r from-pink-500/30 to-cyan-500/30 text-white border border-pink-500/30 shadow-neon-pink/20 shrink-0">
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                </button>
              );
            }

            return (
              <button
                type="button"
                key={game.id}
                onClick={() => handleGameClick(game.id)}
                className="text-left w-full min-w-0 group relative rounded-2xl sm:rounded-3xl glass-panel border border-white/[0.08] hover:border-white/30 p-4 sm:p-7 min-h-[200px] sm:min-h-[300px] flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl active:scale-[0.98] select-none"
                style={{
                  boxShadow: `0 10px 30px -15px ${game.themeColor}33`,
                }}
              >
                {/* Subtle Ambient Light behind card */}
                <div
                  className="absolute inset-0 rounded-2xl sm:rounded-3xl opacity-0 group-hover:opacity-15 blur-xl transition-opacity duration-500 pointer-events-none -z-10"
                  style={{ backgroundColor: game.themeColor }}
                />

                <div className="w-full">
                  {/* Icon Container */}
                  <div
                    className="w-11 h-11 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl flex items-center justify-center mb-3 sm:mb-5 border transition-transform duration-300 group-hover:scale-110 shrink-0"
                    style={{
                      backgroundColor: `${game.themeColor}18`,
                      borderColor: `${game.themeColor}40`,
                      boxShadow: `0 0 16px -3px ${game.themeColor}40`,
                    }}
                  >
                    {getIcon(game.iconName, game.themeColor)}
                  </div>

                  {/* Colored Title */}
                  <h3
                    className="text-[13px] sm:text-xl font-black uppercase tracking-wide leading-tight transition-colors"
                    style={{ color: game.themeColor }}
                  >
                    {game.title}
                  </h3>

                  {/* Description */}
                  <p className="text-[11px] sm:text-xs text-zinc-400 font-medium mt-1.5 sm:mt-1 leading-snug sm:leading-relaxed line-clamp-3 sm:line-clamp-none">
                    {game.description}
                  </p>
                </div>

                {/* Bottom Play Indicator */}
                <div className="w-full mt-3 sm:mt-6 pt-2.5 sm:pt-4 border-t border-white/[0.06] flex items-center justify-between text-[11px] sm:text-xs font-bold text-zinc-300 group-hover:text-white transition-colors">
                  <span className="truncate">Play</span>
                  <div
                    className="w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1 shrink-0"
                    style={{ backgroundColor: `${game.themeColor}25`, color: game.themeColor }}
                  >
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Party Mode Spotlight Banner */}
      {onStartPartyMode && (
        <div className="w-full px-4 sm:px-8 xl:px-12 mt-10">
          <button
            type="button"
            onClick={onStartPartyMode}
            className={`w-full text-left p-5 sm:p-8 rounded-2xl sm:rounded-3xl glass-panel border cursor-pointer flex flex-col md:flex-row items-center justify-between gap-5 transition-all duration-300 hover:scale-[1.005] active:scale-[0.995] relative overflow-hidden ${
              isOnline
                ? 'border-cyan-500/40 hover:border-cyan-400/70 shadow-[0_0_25px_rgba(6,182,212,0.25)]'
                : 'border-brand-pink/40 hover:border-brand-pink/70 shadow-neon-pink/30'
            }`}
          >
            <div className={`absolute inset-0 pointer-events-none ${
              isOnline
                ? 'bg-gradient-to-r from-cyan-950/40 via-blue-950/30 to-transparent'
                : 'bg-gradient-to-r from-pink-950/40 via-purple-950/30 to-transparent'
            }`} />

            <div className="flex items-center gap-4 sm:gap-5 z-10 w-full sm:w-auto">
              <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 ${
                isOnline
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                  : 'bg-brand-pink/20 border-brand-pink/50 text-brand-pink shadow-neon-pink'
              }`}>
                <Flame className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div>
                <div className="flex items-center flex-wrap gap-2 mb-1">
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${
                    isOnline ? 'bg-cyan-400 text-black' : 'bg-brand-pink text-white'
                  }`}>
                    {isOnline ? 'Online Mode' : 'Featured Mode'}
                  </span>
                  <span className="text-[11px] sm:text-xs text-zinc-400 font-semibold">
                    {isOnline ? 'Optimized for Discord & voice calls' : 'Continuous multi-game engine'}
                  </span>
                </div>
                <h3 className="text-lg sm:text-2xl font-black uppercase text-white tracking-wide">
                  {isOnline ? 'Online Party Mode with Chaos Wheel' : 'Party Mode with Chaos Wheel'}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl mt-1 leading-snug">
                  {isOnline
                    ? 'Seamlessly rotates games across Discord and video calls. Spin the interactive neon Chaos Wheel, trigger surprise Mystery Cards, and crown the Party MVP over webcam.'
                    : 'Seamlessly rotates games every round. Spin the interactive neon Chaos Wheel, trigger surprise Mystery Cards, and crown the Party MVP.'}
                </p>
              </div>
            </div>

            <div className="z-10 shrink-0 w-full sm:w-auto flex justify-end">
              <span className={`w-full sm:w-auto justify-center px-6 py-3 rounded-2xl text-white font-black text-xs sm:text-sm flex items-center gap-2 ${
                isOnline
                  ? 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 shadow-[0_0_20px_rgba(6,182,212,0.35)]'
                  : 'bg-gradient-to-r from-brand-pink to-brand-violet shadow-neon-pink'
              }`}>
                <span>Configure &amp; Start</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Community Decks Collapsible Box (matching Party Mode size with distinct glowing violet/purple border) */}
      <div className="w-full px-4 sm:px-8 xl:px-12 mt-6 sm:mt-8">
        <button
          type="button"
          onClick={() => setShowCommunityDecks(!showCommunityDecks)}
          aria-expanded={showCommunityDecks}
          className={`w-full text-left p-5 sm:p-8 rounded-2xl sm:rounded-3xl glass-panel border cursor-pointer flex flex-col md:flex-row items-center justify-between gap-5 transition-all duration-300 hover:scale-[1.005] active:scale-[0.995] relative overflow-hidden ${
            isOnline
              ? 'border-purple-400/50 hover:border-purple-300/80 shadow-[0_0_25px_rgba(168,85,247,0.28)]'
              : 'border-violet-400/50 hover:border-violet-300/80 shadow-[0_0_25px_rgba(139,92,246,0.28)]'
          }`}
        >
          <div className={`absolute inset-0 pointer-events-none ${
            isOnline
              ? 'bg-gradient-to-r from-purple-950/45 via-indigo-950/30 to-transparent'
              : 'bg-gradient-to-r from-violet-950/45 via-purple-950/30 to-transparent'
          }`} />

          <div className="flex items-center gap-4 sm:gap-5 z-10 w-full sm:w-auto">
            <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 ${
              isOnline
                ? 'bg-purple-500/20 border-purple-400/50 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                : 'bg-brand-violet/20 border-violet-400/50 text-violet-300 shadow-neon-violet'
            }`}>
              {isOnline ? <Globe className="w-6 h-6 sm:w-8 sm:h-8" /> : <Sparkles className="w-6 h-6 sm:w-8 sm:h-8" />}
            </div>
            <div>
              <div className="flex items-center flex-wrap gap-2 mb-1">
                <span className={`px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${
                  isOnline ? 'bg-purple-400 text-black' : 'bg-brand-violet text-white'
                }`}>
                  Community
                </span>
                <span className="text-[11px] sm:text-xs text-zinc-400 font-semibold">
                  {isOnline ? 'Custom decks for remote play' : 'Custom player-created decks'}
                </span>
              </div>
              <h3 className="text-lg sm:text-2xl font-black uppercase text-white tracking-wide">
                {isOnline ? 'Community Decks (Online) & Custom Creations' : 'Community Decks & Custom Creations'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl mt-1 leading-snug">
                {showCommunityDecks
                  ? 'Click to collapse player-created decks and custom packs.'
                  : isOnline
                  ? 'Expand to explore custom player-created decks designed for Discord, FaceTime, and voice calls.'
                  : 'Expand to explore custom player-created decks or build and share your own pack.'}
              </p>
            </div>
          </div>

          <div className="z-10 shrink-0 w-full sm:w-auto flex justify-end">
            <span className="w-full sm:w-auto justify-center px-6 py-3 rounded-2xl text-white font-black text-xs sm:text-sm flex items-center gap-2 bg-gradient-to-r from-violet-600 to-purple-500 shadow-neon-violet">
              <span>{showCommunityDecks ? 'Hide Decks' : 'Browse Decks'}</span>
              {showCommunityDecks ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </div>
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
