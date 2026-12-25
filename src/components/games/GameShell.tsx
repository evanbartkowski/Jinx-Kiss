import React, { useState } from 'react';
import { GameMetadata, GameCategory } from '../../types/game';
import { CategorySelector } from '../common/CategorySelector';
import { PlayerSetupModal } from '../common/PlayerSetupModal';
import { SuggestCardModal } from '../common/SuggestCardModal';
import { useGameSettings } from '../../context/GameSettingsContext';
import { soundEffects } from '../../utils/audio';
import { ArrowLeft, RotateCcw, Users, PlusCircle, Coffee, Wine, Shuffle, SlidersHorizontal, TrendingUp } from 'lucide-react';

interface GameShellProps {
  metadata: GameMetadata;
  category: GameCategory;
  onCategoryChange: (cat: GameCategory) => void;
  onExit: () => void;
  onRestart: () => void;
  onShuffle?: () => void;
  onChangeMode?: () => void;
  activePlayerName?: string;
  players?: string[];
  onUpdatePlayers?: (players: string[]) => void;
  children: React.ReactNode;
  supportsNonalcoholic?: boolean;
  progressiveBadge?: string;
  onAdvanceProgressive?: () => void;
}

export const GameShell: React.FC<GameShellProps> = ({
  metadata,
  category,
  onCategoryChange,
  onExit,
  onRestart,
  onShuffle,
  onChangeMode,
  players = [],
  onUpdatePlayers,
  children,
  supportsNonalcoholic = false,
  progressiveBadge,
  onAdvanceProgressive,
}) => {
  const { isNonAlcoholic, setIsNonAlcoholic, playMode } = useGameSettings();
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);

  const displayTitle = isNonAlcoholic && metadata.kidsAlternativeTitle ? metadata.kidsAlternativeTitle : metadata.title;
  const displayTagline = isNonAlcoholic && metadata.kidsAlternativeTagline ? metadata.kidsAlternativeTagline : metadata.tagline;
  const hasPlayers = players.length > 0;

  return (
    <div
      className="relative w-full min-h-[calc(100dvh-5rem)] flex flex-col justify-between py-4 px-4 sm:px-6 lg:px-8 max-w-[1600px] mx-auto"
      onClick={(e) => {
        // Track progression gently when players click primary progression buttons inside the arena
        const target = e.target as HTMLElement | null;
        const btn = target?.closest('button');
        if (btn && onAdvanceProgressive && btn.closest('[data-game-arena="true"]')) {
          const txt = (btn.textContent || '').toLowerCase();
          if (txt.includes('next') || txt.includes('complete') || txt.includes('another')) {
            onAdvanceProgressive();
          }
        }
      }}
    >
      {/* Top Bar Controls */}
      <div className="w-full flex flex-col gap-2.5 pb-2 relative z-20">
        <div className="w-full p-2.5 rounded-2xl bg-zinc-950/80 border border-white/[0.08] backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-2.5">
          {/* Left Controls */}
          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onExit}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 hover:text-white hover:border-white/25 transition-all text-xs font-semibold active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All Games</span>
              </button>

              {onChangeMode && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    onChangeMode();
                  }}
                  aria-label="Change difficulty"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 hover:text-white hover:border-white/25 transition-all text-xs font-semibold active:scale-95 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Difficulty</span>
                </button>
              )}
            </div>

            {/* Mobile Controls Right */}
            <div className="sm:hidden flex items-center gap-1.5">
              {supportsNonalcoholic && (
                <button
                  type="button"
                  onClick={() => setIsNonAlcoholic(!isNonAlcoholic)}
                  aria-label={isNonAlcoholic ? 'Switch to beverage mode' : 'Switch to non-alcoholic mode'}
                  className={`p-2 rounded-xl border transition-all ${
                    isNonAlcoholic
                      ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                      : 'border-white/10 bg-zinc-900 text-zinc-300'
                  }`}
                >
                  {isNonAlcoholic ? <Coffee className="w-4 h-4" /> : <Wine className="w-4 h-4" />}
                </button>
              )}

              {onUpdatePlayers && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    setIsPlayerModalOpen(true);
                  }}
                  aria-label={hasPlayers ? `Manage ${players.length} players` : 'Add players'}
                  className={`flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold active:scale-95 cursor-pointer ${
                    hasPlayers
                      ? 'border border-white/15 bg-zinc-900 text-zinc-200'
                      : 'border border-brand-pink/60 bg-brand-pink/20 text-pink-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-brand-pink" />
                  <span className="tabular-nums">{hasPlayers ? players.length : 'Add'}</span>
                </button>
              )}

              {onShuffle && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playShuffle();
                    onShuffle();
                  }}
                  aria-label="Reshuffle deck"
                  className="p-2 rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 active:scale-95"
                >
                  <Shuffle className="w-4 h-4 text-brand-pink" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onRestart();
                }}
                aria-label="Restart deck"
                className="p-2 rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 active:scale-95"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center Title */}
          <div className="text-center w-full sm:w-auto px-2">
            {metadata.id === 'red-flag-green-flag' ? (
              <h1 className="text-base sm:text-xl font-extrabold uppercase tracking-wide">
                <span className="text-red-400">Red Flag</span>
                <span className="text-zinc-500 mx-1">/</span>
                <span className="text-emerald-400">Green Flag</span>
              </h1>
            ) : (
              <h1
                className="text-base sm:text-xl font-extrabold uppercase tracking-wide"
                style={{ color: metadata.themeColor }}
              >
                {displayTitle}
              </h1>
            )}
            <p className="text-xs text-zinc-300 hidden md:block">{displayTagline}</p>
          </div>

          {/* Desktop Controls Right */}
          <div className="hidden sm:flex items-center gap-1.5">
            {progressiveBadge && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs font-bold tabular-nums">
                <TrendingUp className="w-3.5 h-3.5 text-rose-400" />
                {progressiveBadge}
              </span>
            )}

            {supportsNonalcoholic && (
              <button
                type="button"
                onClick={() => setIsNonAlcoholic(!isNonAlcoholic)}
                aria-label={isNonAlcoholic ? 'Switch to beverage mode' : 'Switch to non-alcoholic mode'}
                title={isNonAlcoholic ? 'Non-alcoholic mode active' : 'Beverage mode active'}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${
                  isNonAlcoholic
                    ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                    : 'border-white/10 bg-zinc-900 text-zinc-300 hover:text-white'
                }`}
              >
                {isNonAlcoholic ? <Coffee className="w-4 h-4" /> : <Wine className="w-4 h-4" />}
              </button>
            )}

            {onUpdatePlayers && (
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setIsPlayerModalOpen(true);
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all text-xs font-bold active:scale-95 cursor-pointer ${
                  hasPlayers
                    ? 'border border-white/15 bg-zinc-900 text-zinc-100 hover:bg-zinc-800'
                    : 'border border-brand-pink/60 bg-brand-pink/20 text-pink-200 hover:bg-brand-pink/30'
                }`}
              >
                <Users className="w-4 h-4 text-brand-pink" />
                <span className="tabular-nums">{hasPlayers ? `${players.length} Players` : 'Add Players'}</span>
              </button>
            )}

            {onShuffle && (
              <button
                type="button"
                onClick={() => {
                  soundEffects.playShuffle();
                  onShuffle();
                }}
                aria-label="Reshuffle deck"
                title="Reshuffle All Cards"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 hover:text-white hover:border-white/25 transition-all text-xs font-semibold active:scale-95 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-brand-pink" />
                <span className="hidden lg:inline">Shuffle</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onRestart();
              }}
              aria-label="Restart deck"
              title="Restart Deck"
              className="p-2 rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 hover:text-white hover:bg-zinc-800 transition-all cursor-pointer active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Selector Strip */}
        <div className="w-full border-t border-b border-white/[0.06] py-1 min-w-0 overflow-hidden">
          <CategorySelector
            applicableCategories={metadata.applicableCategories}
            currentCategory={category}
            onSelectCategory={onCategoryChange}
          />
        </div>
      </div>

      {/* Main Game Arena */}
      <div data-game-arena="true" className="flex-1 flex flex-col justify-center items-center py-4 sm:py-6 w-full relative z-10 card-deal">
        {children}
      </div>

      {/* Bottom Request Card Button */}
      <div className="w-full pt-4 flex items-center justify-center border-t border-white/[0.06] relative z-10">
        <button
          type="button"
          onClick={() => setIsSuggestModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-zinc-900/70 text-xs font-semibold text-zinc-300 hover:text-white hover:border-brand-pink/50 transition-all active:scale-95"
        >
          <PlusCircle className="w-4 h-4 text-brand-pink" />
          <span>Request a Card</span>
        </button>
      </div>

      {onUpdatePlayers && (
        <PlayerSetupModal
          isOpen={isPlayerModalOpen}
          onClose={() => setIsPlayerModalOpen(false)}
          players={players}
          onUpdatePlayers={onUpdatePlayers}
        />
      )}

      <SuggestCardModal
        key={`${metadata.id}_${category}_${playMode}_${Number(isSuggestModalOpen)}`}
        isOpen={isSuggestModalOpen}
        onClose={() => setIsSuggestModalOpen(false)}
        prefilledGameId={metadata.id}
        prefilledCategory={category}
      />
    </div>
  );
};
