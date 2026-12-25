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
            ? 'Intense call dares, brutal adult roasts, messy confessions, and high-stakes tests. Anyone can pass.'
            : 'Bold physical dares, adults-only roasts, dark humor, and high-adrenaline challenges. Anyone can pass.',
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
          <span className="text-red-500">Red Flag</span> <span className="text-zinc-500">/</span> <span className="text-emerald-400">Green Flag</span>
        </span>
      );
    }
    if (metadata.id === 'chaos-mix') {
      return (
        <span className="text-base sm:text-2xl font-extrabold uppercase tracking-wide text-fuchsia-300">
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

  const selectedDetails = getCategoryDetails(selectedCategory);

  return (
    <div className="w-full max-w-[1600px] mx-auto flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-4 sm:py-5 animate-fade-in select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-3 pb-3 border-b border-white/[0.08]">
        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            onBack();
          }}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 bg-zinc-900/90 text-zinc-200 hover:text-white hover:border-white/25 transition-all text-xs sm:text-sm font-bold active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Games</span>
        </button>

        <div className="text-right">
          <span className="text-[11px] uppercase tracking-wider text-zinc-300 font-semibold block">
            {renderGameTitle()}
          </span>
        </div>
      </div>

      {/* Main Title & Controls Banner */}
      <div className="text-center w-full mb-4 sm:mb-5">
        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold uppercase tracking-tight text-white leading-tight">
          Select Difficulty
        </h2>
        <p id="mode-selection-hint" className="text-xs sm:text-sm text-zinc-300 mt-1.5">
          {isMobile ? 'Tap a difficulty to play.' : 'Click a difficulty to select it, then click again or press Start Game.'}
        </p>

        {/* Control Toolbar */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-3 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setIsProgressive(!isProgressive);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              isProgressive
                ? 'bg-rose-950/80 border-rose-500 text-rose-100'
                : 'bg-white/[0.04] border-white/15 text-zinc-200 hover:text-white hover:border-white/25'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-rose-400" />
            <span>Progressive Difficulty:</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                isProgressive ? 'bg-rose-500 text-white' : 'bg-white/10 text-zinc-200'
              }`}
            >
              {isProgressive ? 'ON' : 'OFF'}
            </span>
          </button>

          {activeSession && (
            <div className="flex items-center gap-2 p-1.5 rounded-xl bg-purple-950/60 border border-brand-violet/50 text-xs">
              <div className="flex items-center gap-1.5 pl-2 text-purple-200 font-bold">
                <History className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                <span className="truncate max-w-[140px] sm:max-w-none">
                  Saved: {CATEGORY_LABELS[activeSession.category]?.label || activeSession.category} (R{activeSession.currentRound})
                </span>
              </div>
              <button
                type="button"
                onClick={handleResumeSession}
                className="px-3 py-1 rounded-lg bg-brand-pink text-white font-bold text-xs hover:bg-pink-500 transition-all cursor-pointer flex items-center gap-1"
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

      {/* Balanced 5-Card Grid */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 my-auto">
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
              className={`text-left w-full group relative rounded-2xl glass-panel p-3.5 sm:p-5 min-h-[150px] sm:min-h-[175px] flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                isSelected
                  ? 'ring-2 ring-white/90 bg-white/[0.08]'
                  : isSavedSessionCategory
                  ? 'border-brand-violet/70 ring-1 ring-brand-violet/40'
                  : 'border border-white/[0.1] hover:border-white/30'
              }`}
              style={{
                borderColor: isSelected ? info.color : undefined,
              }}
            >
              <div className="w-full">
                <div className="flex items-center justify-between gap-1.5 mb-2">
                  <span className="text-xl sm:text-2xl" aria-hidden="true">{info.icon}</span>
                  {isSelected && !isMobile ? (
                    <span
                      className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full text-white flex items-center gap-1"
                      style={{ backgroundColor: info.color }}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Selected</span>
                    </span>
                  ) : isSavedSessionCategory ? (
                    <span className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-brand-violet text-white">
                      R{activeSession.currentRound} Saved
                    </span>
                  ) : (
                    <span
                      className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border truncate max-w-[115px]"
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
                  className="text-sm sm:text-lg font-extrabold uppercase tracking-wide mb-1"
                  style={{ color: info.color }}
                >
                  {meta.label}
                </h3>

                <p className="text-xs text-zinc-300 leading-snug">
                  {info.desc}
                </p>
              </div>

              <div className="w-full mt-3 pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs font-bold text-zinc-200 group-hover:text-white">
                <span>{isMobile ? 'Tap to Play' : isSelected ? 'Click to Play' : 'Select'}</span>
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center transition-transform group-hover:translate-x-0.5 shrink-0"
                  style={{ backgroundColor: `${info.color}28`, color: info.color }}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Prominent Start Game Action Bar */}
      <div className="w-full hidden md:flex flex-col items-center gap-2 pt-5 pb-2">
        <button
          type="button"
          onClick={handleStartGame}
          className="group px-12 py-4 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-lg shadow-neon-pink hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center gap-2.5"
        >
          <Play className="w-5 h-5 fill-white" />
          <span>START GAME</span>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>

        <span className="text-xs text-zinc-300 font-semibold text-center">
          Starting with <span className="font-bold text-white uppercase">{CATEGORY_LABELS[selectedCategory]?.label || selectedCategory}</span>
          {isProgressive && <span className="text-rose-300 ml-1.5 font-bold">· Progressive ramping every 5 rounds</span>}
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
