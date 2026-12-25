import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect } from 'react';
import { PromptItem } from '../../types/game';
import { sessionService } from '../../services/sessionService';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { ArrowRight, Flag, HelpCircle, SkipForward } from 'lucide-react';

interface RedFlagGreenFlagGameProps {
  prompts: PromptItem[];
  players: string[];
}

export const RedFlagGreenFlagGame: React.FC<RedFlagGreenFlagGameProps> = ({ prompts, players }) => {
  const rollForLegendaryCard = useLegendaryDraw();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [selectedFlag, setSelectedFlag] = useState<'red' | 'green' | 'depends' | null>(null);
  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const initial = prompts[0] || {
      id: 'init-rf',
      gameId: 'red-flag-green-flag',
      category: 'medium',
      text: 'Scenario…',
    };
    return rollForLegendaryCard(initial, initial.category || 'medium', 'red-flag-green-flag', 0.02, initial.playMode);
  });

  const isLegendary = isPromptLegendary(activePrompt);
  const activePlayer = players.length > 0 ? players[playerIndex % players.length] : null;

  useEffect(() => {
    if (isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  const handleVote = (choice: 'red' | 'green' | 'depends') => {
    setSelectedFlag(choice);
    soundEffects.playVoteSubmit();
  };

  const nextCard = () => {
    soundEffects.playCardFlip();
    setSelectedFlag(null);
    if (players.length > 0) setPlayerIndex((prev) => (prev + 1) % players.length);
    const nextIdx = (currentIndex + 1) % prompts.length;
    setCurrentIndex(nextIdx);
    const nextP = prompts[nextIdx] || prompts[0];
    sessionService.markCardSeen(`${nextP.playMode || 'in-person'}_red-flag-green-flag_${nextP.category}`, nextP.id);
    setActivePrompt(rollForLegendaryCard(nextP, nextP.category || 'medium', 'red-flag-green-flag', 0.02, nextP?.playMode));
  };

  if (!activePrompt) return <RemovedPrompt onNext={nextCard} />;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      <div className="flex items-center gap-3 flex-wrap justify-center">
        {isLegendary ? (
          <LegendaryCardBadge title={activePrompt.legendaryTitle || 'LEGENDARY JUDGMENT'} size="lg" />
        ) : (
          <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-zinc-950/80 border border-white/15 flex items-center gap-2">
            <span className="text-red-400">Red Flag</span>
            <span className="text-zinc-500">/</span>
            <span className="text-emerald-400">Green Flag</span>
          </span>
        )}
        {activePlayer && (
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-zinc-900 border border-white/15 text-white">
            Judge: {activePlayer}
          </span>
        )}
      </div>

      <div
        key={activePrompt.id}
        className={`w-full min-h-[320px] sm:min-h-[420px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary
            ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30'
            : selectedFlag === 'red'
            ? 'border-red-500/60'
            : selectedFlag === 'green'
            ? 'border-emerald-500/60'
            : selectedFlag === 'depends'
            ? 'border-amber-500/60'
            : 'border-white/15'
        }`}
      >
        <span className="text-xs uppercase tracking-wider text-zinc-300 font-semibold tabular-nums">
          Scenario {currentIndex + 1} / {prompts.length}
        </span>

        <p className={`text-2xl sm:text-4xl md:text-5xl font-extrabold leading-snug my-6 max-w-4xl ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
          "{activePrompt.text}"
        </p>

        {selectedFlag && (
          <span
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold animate-fade-in ${
              selectedFlag === 'red'
                ? 'bg-red-950 border border-red-500/50 text-red-200'
                : selectedFlag === 'green'
                ? 'bg-emerald-950 border border-emerald-500/50 text-emerald-200'
                : 'bg-amber-950 border border-amber-500/50 text-amber-200'
            }`}
          >
            {selectedFlag === 'red'
              ? 'Red Flag — Dealbreaker'
              : selectedFlag === 'green'
              ? 'Green Flag — Keeper'
              : 'It Depends — Defend Your Context'}
          </span>
        )}

        <div className="w-full max-w-md mt-4">
          <CardRatingBar prompt={activePrompt} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        <button
          type="button"
          onClick={() => handleVote('red')}
          disabled={!!selectedFlag}
          className={`flex-1 min-w-[110px] max-w-[200px] py-4 rounded-2xl border font-extrabold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            selectedFlag === 'red'
              ? 'bg-red-600 border-red-400 text-white shadow-neon-red'
              : 'bg-red-950/40 border-red-500/40 text-red-200 hover:bg-red-900/60 disabled:opacity-50'
          }`}
        >
          <Flag className="w-4 h-4 fill-current" />
          <span>Red Flag</span>
        </button>

        <button
          type="button"
          onClick={() => handleVote('green')}
          disabled={!!selectedFlag}
          className={`flex-1 min-w-[110px] max-w-[200px] py-4 rounded-2xl border font-extrabold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            selectedFlag === 'green'
              ? 'bg-emerald-600 border-emerald-400 text-white shadow-neon-green'
              : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/60 disabled:opacity-50'
          }`}
        >
          <Flag className="w-4 h-4 fill-current" />
          <span>Green Flag</span>
        </button>

        <button
          type="button"
          onClick={() => handleVote('depends')}
          disabled={!!selectedFlag}
          className={`flex-1 min-w-[110px] max-w-[200px] py-4 rounded-2xl border font-extrabold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            selectedFlag === 'depends'
              ? 'bg-amber-600 border-amber-400 text-white shadow-neon-amber'
              : 'bg-amber-950/40 border-amber-500/40 text-amber-200 hover:bg-amber-900/60 disabled:opacity-50'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>It Depends</span>
        </button>

        <button
          type="button"
          onClick={nextCard}
          className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm shadow-neon-green flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
        >
          {selectedFlag ? <span>Next Scenario</span> : <><SkipForward className="w-4 h-4" /><span>Skip</span></>}
          {selectedFlag && <ArrowRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
