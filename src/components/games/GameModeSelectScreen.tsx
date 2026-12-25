import React, { useState } from 'react';
import { GameMetadata, GameCategory } from '../../types/game';
import { CATEGORY_LABELS } from '../../data/gamesConfig';
import { sessionService, GameSession } from '../../services/sessionService';
import { useGameSettings } from '../../context/GameSettingsContext';
import { AgeConfirmationModal } from '../common/AgeConfirmationModal';
import { soundEffects } from '../../utils/audio';
import { ArrowLeft, ArrowRight, TrendingUp, History, Play, CheckCircle2 } from 'lucide-react';
import { requiresAdultConfirmation } from '../../utils/contentPolicy';

interface GameModeSelectScreenProps {
  metadata: GameMetadata;
  onSelectCategory: (category: GameCategory, progressive?: boolean) => void;
  onBack: () => void;
}

export const GameModeSelectScreen: React.FC<GameModeSelectScreenProps> = ({
  metadata,
  onSelectCategory,
  onBack,
}) => {
  const { isAgeConfirmed, confirmAge, playMode } = useGameSettings();
  const isOnline = playMode === 'online';
  const [pendingCategory, setPendingCategory] = useState<GameCategory | null>(null);

  const [activeSession, setActiveSession] = useState<GameSession | null>(() => {
    const current = sessionService.getActiveSession();
    if (current && current.gameId === metadata.id) {
      return current;
    }
    return null;
  });

  const [selectedCategory, setSelectedCategory] = useState<GameCategory>(() => {
    if (activeSession) return activeSession.category;
    return 'medium';
  });
  const [isProgressive, setIsProgressive] = useState(false);

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // 5 Total Difficulties
  const categories: GameCategory[] = [
    'easy',
    'medium',
    'couples',
    'spicy',
    'extreme',
  ];

  const getCategoryDetails = (cat: GameCategory) => {
    switch (cat) {
      case 'easy':
        return {
          color: '#10B981',
          icon: '🟢',
          badge: 'Kid Friendly',
          desc: 'Casual, funny, kid friendly prompts perfect for warming up any group.',
        };
      case 'medium':
        return {
          color: '#3B82F6',
          icon: '🔵',
          badge: 'Personal & Bold',
          desc: 'Revealing, funny, and slightly embarrassing group questions.',
        };
      case 'couples':
        return {
          color: '#EC4899',
          icon: '💖',
          badge: 'Romance & Chemistry',
          desc: 'Deep connection, romantic tension, and relationship confessions.',
        };
      case 'spicy':
        return {
          color: '#F43F5E',
          icon: '🌹',
          badge: '18+ · Flirty & Wild',
          desc: '18+ adults-only flirty, provocative, and uncensored late-night prompts.',
        };
      case 'extreme':
        return {
          color: '#EF4444',
          icon: '🔴',
          badge: '18+ · No Limits',
          desc: isOnline
            ? 'Intense call dares, adults-only roasts, messy confessions, and high-stakes tests.'
            : 'Bold physical dares, adults-only roasts, dark humor, and high-adrenaline challenges.',
        };
      default:
        return {
          color: metadata.themeColor,
          icon: '✨',
          badge: 'Standard',
          desc: 'Great for any party.',
        };
    }
  };

  const triggerGameLaunch = (categoryToStart: GameCategory) => {
    soundEffects.playGameStart();
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
    onSelectCategory(categoryToStart, isProgressive);
  };

  const handleCategoryClick = (cat: GameCategory) => {
    setSelectedCategory(cat);

    // Selecting the active card starts the game; mobile keeps its single-tap launch.
    if (isMobile || cat === selectedCategory) {
      if (requiresAdultConfirmation(cat) && !isAgeConfirmed) {
        setPendingCategory(cat);
        return;
      }
      triggerGameLaunch(cat);
    } else {
      soundEffects.playCardFlip();
    }
  };

  const handleAgeConfirm = () => {
    confirmAge();
    if (pendingCategory) {
      const catToStart = pendingCategory;
      setSelectedCategory(catToStart);
      setPendingCategory(null);
      triggerGameLaunch(catToStart);
    }
  };

  const handleStartGame = () => {
    if (requiresAdultConfirmation(selectedCategory) && !isAgeConfirmed) {
      setPendingCategory(selectedCategory);
      return;
    }
    triggerGameLaunch(selectedCategory);
  };

  const handleResumeSession = () => {
    if (!activeSession) return;
    if (requiresAdultConfirmation(activeSession.category) && !isAgeConfirmed) {
      setPendingCategory(activeSession.category);
      return;
    }
    soundEffects.playGameStart();
    onSelectCategory(activeSession.category, isProgressive);
  };

  const renderGameTitle = () => {
    if (metadata.id === 'red-flag-green-flag') {
      return (
        <span className="text-base sm:text-2xl font-black uppercase tracking-wide">
          <span className="text-red-500 drop-shadow-[0_0_12px_rgba(239,68,68,0.5)]">Red Flag</span>{' '}
          <span className="text-zinc-500">/</span>{' '}
          <span className="text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]">Green Flag</span>
        </span>
      );
    }
    if (metadata.id === 'chaos-mix') {
      return (
        <span className="text-base sm:text-2xl font-black uppercase tracking-wide bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
          {metadata.title}
        </span>
      );
    }
    return (
      <span
        className="text-base sm:text-2xl font-black uppercase tracking-wide"
        style={{ color: metadata.themeColor }}
      >
        {metadata.title}
      </span>
    );
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto flex flex-col justify-between px-4 sm:px-8 xl:px-12 py-5 sm:py-7 animate-fade-in select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-4 pb-3 border-b border-white/[0.08]">
        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            onBack();
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-2xl border border-white/10 bg-zinc-900/90 text-zinc-200 hover:text-white hover:border-white/25 transition-all text-xs sm:text-sm font-bold active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Games</span>
        </button>

        <div className="text-right">
          {renderGameTitle()}
        </div>
      </div>

      {/* Main Title & Controls Banner */}
      <div className="text-center w-full mb-5 sm:mb-8">
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-white leading-tight drop-shadow-[0_0_24px_rgba(255,77,166,0.22)]">
          Select <span className="text-brand-gradient">Difficulty</span>
        </h2>
        <p id="mode-selection-hint" className="text-xs sm:text-sm text-zinc-400 font-medium mt-2">
          {isMobile ? 'Tap a difficulty to play.' : 'Click a difficulty to select it, then click again or press Start Game.'}
        </p>

        {/* Control Toolbar */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-4 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setIsProgressive(!isProgressive);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
              isProgressive
                ? 'bg-rose-950/70 border-rose-500 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
                : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:text-white hover:border-white/25'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-rose-400" />
            <span>Progressive Difficulty:</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                isProgressive ? 'bg-rose-500 text-white' : 'bg-white/10 text-zinc-300'
              }`}
            >
              {isProgressive ? 'ON' : 'OFF'}
            </span>
          </button>

          {activeSession && (
            <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-purple-950/60 border border-brand-violet/50 text-xs shadow-neon-violet/25">
              <div className="flex items-center gap-1.5 pl-2 text-purple-200 font-bold">
                <History className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                <span className="truncate max-w-[140px] sm:max-w-none">
                  Saved: {CATEGORY_LABELS[activeSession.category]?.label || activeSession.category} (R{activeSession.currentRound})
                </span>
              </div>
              <button
                type="button"
                onClick={handleResumeSession}
                className="px-3 py-1.5 rounded-xl bg-brand-pink text-white font-black text-xs hover:bg-pink-500 transition-all cursor-pointer flex items-center gap-1 shadow-neon-pink/40"
              >
                <Play className="w-3 h-3 fill-white" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                aria-label="Discard saved session"
                onClick={() => {
                  soundEffects.playClick();
                  sessionService.clearActiveSession();
                  setActiveSession(null);
                }}
                className="px-2 py-1 rounded-lg text-zinc-300 hover:text-white text-xs hover:bg-zinc-800 transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Original Glowing Arcade 5-Card Grid */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-5 xl:gap-6 my-auto">
        {categories.map((cat) => {
          const info = getCategoryDetails(cat);
          const meta = CATEGORY_LABELS[cat] || { label: cat };
          const isSelected = selectedCategory === cat;
          const isSavedSessionCategory = activeSession && activeSession.category === cat;

          return (
            <button
              type="button"
              key={cat}
              onClick={() => handleCategoryClick(cat)}
              aria-pressed={isSelected}
              aria-describedby="mode-selection-hint"
              className={`text-left w-full group relative rounded-2xl sm:rounded-3xl glass-panel p-4 sm:p-6 min-h-[160px] sm:min-h-[260px] flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl active:scale-[0.98] ${
                isSelected
                  ? 'border-2'
                  : isSavedSessionCategory
                  ? 'border border-brand-violet/70'
                  : 'border border-white/[0.1] hover:border-white/30'
              }`}
              style={{
                borderColor: isSelected ? info.color : undefined,
                boxShadow: isSelected
                  ? `0 0 0 1px ${info.color}60, 0 0 32px ${info.color}40, 0 14px 30px -12px ${info.color}60`
                  : `0 10px 30px -15px ${info.color}30`,
              }}
            >
              {/* Subtle Ambient Glow behind card */}
              <div
                className={`absolute inset-0 rounded-2xl sm:rounded-3xl blur-xl transition-opacity duration-500 pointer-events-none -z-10 ${
                  isSelected ? 'opacity-30' : 'opacity-0 group-hover:opacity-20'
                }`}
                style={{ backgroundColor: info.color }}
              />

              <div className="w-full">
                <div className="flex items-center justify-between gap-2 mb-3 sm:mb-5">
                  <span className="text-2xl sm:text-4xl" aria-hidden="true">{info.icon}</span>
                  {isSelected && !isMobile ? (
                    <span
                      className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full text-white flex items-center gap-1 shadow-md"
                      style={{ backgroundColor: info.color }}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Selected</span>
                    </span>
                  ) : isSavedSessionCategory ? (
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand-violet text-white shadow-neon-violet">
                      R{activeSession.currentRound} Saved
                    </span>
                  ) : (
                    <span
                      className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-sm truncate max-w-[130px]"
                      style={{
                        color: info.color,
                        backgroundColor: `${info.color}18`,
                        borderColor: `${info.color}45`,
                      }}
                    >
                      {info.badge}
                    </span>
                  )}
                </div>

                <h3
                  className="text-lg sm:text-xl lg:text-2xl font-black uppercase tracking-wide mb-1.5 sm:mb-2 transition-colors"
                  style={{ color: info.color }}
                >
                  {meta.label}
                </h3>

                <p className="text-xs sm:text-sm text-zinc-400 font-medium leading-relaxed">
                  {info.desc}
                </p>
              </div>

              {/* Bottom Card Action */}
              <div className="w-full mt-4 sm:mt-6 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-bold text-zinc-300 group-hover:text-white transition-colors">
                <span>{isMobile ? 'Tap to Play' : isSelected ? 'Click to Play' : 'Select'}</span>
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1 shrink-0"
                  style={{
                    backgroundColor: `${info.color}25`,
                    color: info.color,
                  }}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Prominent Start Game Action Bar */}
      <div className="w-full hidden md:flex flex-col items-center gap-2.5 pt-7 sm:pt-9 pb-2">
        <button
          type="button"
          onClick={handleStartGame}
          className="group relative px-12 sm:px-16 py-4 sm:py-5 rounded-3xl bg-gradient-to-r from-brand-pink via-purple-600 to-brand-violet hover:from-pink-500 hover:to-purple-500 text-white font-black text-base sm:text-xl shadow-[0_0_35px_rgba(255,77,166,0.6)] hover:shadow-[0_0_55px_rgba(168,85,247,0.85)] hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-3"
        >
          <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white" />
          <span>START GAME</span>
          <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-1.5 transition-transform" />
        </button>

        <span className="text-xs text-zinc-400 font-semibold tracking-wide text-center">
          Starting with <span className="font-bold text-white uppercase">{CATEGORY_LABELS[selectedCategory]?.label || selectedCategory}</span>
          {isProgressive && <span className="text-rose-400 ml-1.5 font-bold">• Progressive Ramping Active</span>}
        </span>
      </div>

      <AgeConfirmationModal
        isOpen={!!pendingCategory}
        onConfirm={handleAgeConfirm}
        onCancel={() => setPendingCategory(null)}
      />
    </div>
  );
};
