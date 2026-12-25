import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect } from 'react';
import { PromptItem } from '../../types/game';
import { useGameSettings } from '../../context/GameSettingsContext';
import { sessionService } from '../../services/sessionService';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { ArrowRight, Wine, Coffee, MessageCircleQuestion, SkipForward } from 'lucide-react';

interface TruthOrSipGameProps {
  prompts: PromptItem[];
  players: string[];
}

export const TruthOrSipGame: React.FC<TruthOrSipGameProps> = ({ prompts, players }) => {
  const { isNonAlcoholic, selectedCategory } = useGameSettings();
  const rollForLegendaryCard = useLegendaryDraw();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [choice, setChoice] = useState<'answer' | 'sip' | null>(null);
  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const initial = prompts[0] || {
      id: 'init-tos',
      gameId: 'truth-or-sip',
      category: 'medium',
      text: 'Truth or Sip…',
    };
    return rollForLegendaryCard(initial, initial.category || 'medium', 'truth-or-sip', 0.02, initial.playMode);
  });

  const isLegendary = isPromptLegendary(activePrompt);
  const activePlayer = players.length > 0 ? players[playerIndex % players.length] : null;
  const isKids = isNonAlcoholic;
  const penaltyLabel = isKids ? 'Do the Forfeit' : isNonAlcoholic ? 'Take a Sip (Soda/Water)' : 'Take a Sip';

  useEffect(() => {
    if (isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  const handleChoice = (selected: 'answer' | 'sip') => {
    setChoice(selected);
    soundEffects.playVoteSubmit();
  };

  const nextCard = () => {
    soundEffects.playCardFlip();
    setChoice(null);
    const nextIdx = (currentIndex + 1) % prompts.length;
    setCurrentIndex(nextIdx);
    const nextP = prompts[nextIdx] || prompts[0];
    sessionService.markCardSeen(`${nextP.playMode || 'in-person'}_truth-or-sip_${nextP.category}`, nextP.id);
    setActivePrompt(rollForLegendaryCard(nextP, nextP.category || 'medium', 'truth-or-sip', 0.02, nextP?.playMode));
    if (players.length > 0) setPlayerIndex((prev) => (prev + 1) % players.length);
  };

  if (!activePrompt) return <RemovedPrompt onNext={nextCard} />;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      {activePlayer && (
        <div className="text-center">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-amber-300">{activePlayer}</h2>
        </div>
      )}

      <div
        key={activePrompt.id}
        className={`w-full min-h-[320px] sm:min-h-[420px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30' : 'border-amber-500/45'
        }`}
      >
        <div className="flex items-center gap-2.5 flex-wrap justify-center">
          {isLegendary ? (
            <LegendaryCardBadge title={activePrompt.legendaryTitle || (isKids ? 'LEGENDARY FORFEIT' : 'LEGENDARY TRUTH')} size="lg" />
          ) : (
            <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-950/60 border border-amber-500/50 text-amber-200">
              {isKids ? 'Truth or Snack' : 'Truth or Sip'}
            </span>
          )}
          <span className="text-xs text-zinc-300 tabular-nums">
            Card {currentIndex + 1} / {prompts.length}
          </span>
        </div>

        <p className={`text-2xl sm:text-4xl md:text-5xl font-extrabold leading-snug my-6 max-w-4xl ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
          "{activePrompt.text}"
        </p>

        {choice && (
          <span
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold animate-fade-in ${
              choice === 'answer'
                ? 'bg-amber-950/80 border border-amber-500/50 text-amber-200'
                : 'bg-pink-950/80 border border-pink-500/50 text-pink-200'
            }`}
          >
            {choice === 'answer' ? 'Answered truthfully' : isKids ? 'Completed forfeit' : 'Took the sip penalty'}
          </span>
        )}

        <div className="w-full max-w-md mt-4">
          <CardRatingBar prompt={activePrompt} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        <button
          type="button"
          onClick={() => handleChoice('answer')}
          disabled={!!choice}
          className={`flex-1 min-w-[140px] max-w-[230px] py-4 rounded-2xl border font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            choice === 'answer'
              ? 'bg-amber-600 border-amber-400 text-white shadow-neon-amber'
              : 'bg-amber-950/40 border-amber-500/40 text-amber-200 hover:bg-amber-900/60 disabled:opacity-50'
          }`}
        >
          <MessageCircleQuestion className="w-5 h-5" />
          <span>I&apos;ll Answer</span>
        </button>

        <button
          type="button"
          onClick={() => handleChoice('sip')}
          disabled={!!choice}
          className={`flex-1 min-w-[140px] max-w-[250px] py-4 rounded-2xl border font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            choice === 'sip'
              ? 'bg-pink-600 border-pink-400 text-white shadow-neon-pink'
              : 'bg-pink-950/40 border-pink-500/40 text-pink-200 hover:bg-pink-900/60 disabled:opacity-50'
          }`}
        >
          {isNonAlcoholic ? <Coffee className="w-5 h-5" /> : <Wine className="w-5 h-5" />}
          <span>{penaltyLabel}</span>
        </button>

        <button
          type="button"
          onClick={nextCard}
          className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-sm sm:text-base shadow-neon-amber flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
        >
          {choice ? <span>Next Round</span> : <><SkipForward className="w-4 h-4" /><span>Skip</span></>}
          {choice && <ArrowRight className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};
