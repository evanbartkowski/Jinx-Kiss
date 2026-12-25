import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect, useRef } from 'react';
import { PromptItem } from '../../types/game';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { sessionService } from '../../services/sessionService';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { ArrowRight, RotateCw, SkipForward, Flame, Sparkles } from 'lucide-react';

interface TruthOrDareGameProps {
  prompts: PromptItem[];
  players: string[];
}

export const TruthOrDareGame: React.FC<TruthOrDareGameProps> = ({ prompts, players }) => {
  const rollForLegendaryCard = useLegendaryDraw();
  const [selectedType, setSelectedType] = useState<'truth' | 'dare'>('truth');
  const [currentPrompt, setCurrentPrompt] = useLivePromptState<PromptItem | null>(null);
  const [usedPromptIds, setUsedPromptIds] = useState<Set<string>>(new Set());
  const [playerIndex, setPlayerIndex] = useState(0);
  const [sameChoiceStreak, setSameChoiceStreak] = useState(0);
  const timerRef = useRef<number | null>(null);

  const truths = prompts.filter((p) => p.type === 'truth');
  const dares = prompts.filter((p) => p.type === 'dare');
  const activePlayer = players.length > 0 ? players[playerIndex % players.length] : null;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const pickNextPrompt = (type: 'truth' | 'dare') => {
    if (type === selectedType && currentPrompt) {
      setSameChoiceStreak((s) => s + 1);
    } else {
      setSameChoiceStreak(1);
    }
    setSelectedType(type);

    const pool = type === 'truth' ? truths : dares;
    if (pool.length === 0) return;
    const available = pool.filter((p) => !usedPromptIds.has(p.id));

    let chosen: PromptItem;
    if (available.length > 0) {
      chosen = available[Math.floor(Math.random() * available.length)];
      setUsedPromptIds((prev) => new Set(prev).add(chosen.id));
    } else {
      chosen = pool[Math.floor(Math.random() * pool.length)];
      setUsedPromptIds(new Set([chosen.id]));
    }

    sessionService.markCardSeen(`${chosen.playMode || 'in-person'}_truth-or-dare_${chosen.category}`, chosen.id);
    const rolled = rollForLegendaryCard(chosen, chosen.category || 'medium', 'truth-or-dare', 0.02, chosen.playMode);

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCurrentPrompt(rolled);
      if (isPromptLegendary(rolled)) triggerLegendaryCardEffects(rolled);
      else soundEffects.playCardFlip();
    }, 100);
  };

  const advanceTurn = () => {
    if (players.length > 0) setPlayerIndex((prev) => (prev + 1) % players.length);
    setCurrentPrompt(null);
    setSameChoiceStreak(0);
  };

  const completeTurn = () => {
    if (selectedType === 'dare') {
      fireConfetti({
        particleCount: 35,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#A855F7', '#FF4DA6'],
      });
    }
    soundEffects.playSuccess();
    advanceTurn();
  };

  const isLegendary = isPromptLegendary(currentPrompt);

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      {activePlayer && (
        <div className="text-center">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
            {activePlayer}&apos;s Turn
          </h2>
        </div>
      )}

      {sameChoiceStreak >= 3 && (
        <div className="px-4 py-1.5 rounded-full bg-amber-950/70 border border-amber-400/50 text-amber-200 text-xs font-bold">
          {sameChoiceStreak} {selectedType}s in a row — bold enough to flip sides?
        </div>
      )}

      {!currentPrompt ? (
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 my-2 card-deal">
          <button
            type="button"
            onClick={() => pickNextPrompt('truth')}
            disabled={truths.length === 0}
            className="group p-8 sm:p-14 min-h-[240px] sm:min-h-[380px] rounded-3xl glass-panel border border-brand-pink/45 hover:border-brand-pink flex flex-col items-center justify-between text-center transition-all duration-200 hover:-translate-y-1 active:scale-95 cursor-pointer disabled:opacity-40"
          >
            <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl bg-brand-pink/20 border border-brand-pink/50 flex items-center justify-center text-brand-pink group-hover:scale-105 transition-transform">
              <Sparkles className="w-8 h-8 sm:w-12 sm:h-12" />
            </div>

            <div className="my-3">
              <h3 className="text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-wider">Truth</h3>
              <p className="text-xs sm:text-sm text-zinc-300 mt-2 max-w-xs leading-relaxed">
                Confess unfiltered secrets, wild memories, and honest answers.
              </p>
            </div>

            <span className="text-xs font-bold text-pink-200 bg-pink-950/80 border border-pink-500/45 px-4 py-1.5 rounded-full tabular-nums">
              {truths.length} Truths
            </span>
          </button>

          <button
            type="button"
            onClick={() => pickNextPrompt('dare')}
            disabled={dares.length === 0}
            className="group p-8 sm:p-14 min-h-[240px] sm:min-h-[380px] rounded-3xl glass-panel border border-brand-violet/45 hover:border-brand-violet flex flex-col items-center justify-between text-center transition-all duration-200 hover:-translate-y-1 active:scale-95 cursor-pointer disabled:opacity-40"
          >
            <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl bg-brand-violet/20 border border-brand-violet/50 flex items-center justify-center text-purple-300 group-hover:scale-105 transition-transform">
              <Flame className="w-8 h-8 sm:w-12 sm:h-12" />
            </div>

            <div className="my-3">
              <h3 className="text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-wider">Dare</h3>
              <p className="text-xs sm:text-sm text-zinc-300 mt-2 max-w-xs leading-relaxed">
                Take bold challenges and high-energy group dares.
              </p>
            </div>

            <span className="text-xs font-bold text-purple-200 bg-purple-950/80 border border-purple-500/45 px-4 py-1.5 rounded-full tabular-nums">
              {dares.length} Dares
            </span>
          </button>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center gap-5 card-deal">
          <div
            className={`w-full min-h-[320px] sm:min-h-[420px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center transition-all ${
              isLegendary
                ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30'
                : selectedType === 'truth'
                ? 'border-brand-pink/55'
                : 'border-brand-violet/55'
            }`}
          >
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              {isLegendary ? (
                <LegendaryCardBadge title={currentPrompt.legendaryTitle || `LEGENDARY ${selectedType.toUpperCase()}`} size="lg" />
              ) : (
                <span
                  className={`px-5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border ${
                    selectedType === 'truth'
                      ? 'bg-brand-pink/20 border-brand-pink/70 text-pink-200'
                      : 'bg-brand-violet/20 border-brand-violet/70 text-violet-200'
                  }`}
                >
                  {selectedType}
                </span>
              )}
              {currentPrompt.authorUsername && (
                <span className="text-xs text-zinc-300">by @{currentPrompt.authorUsername}</span>
              )}
            </div>

            <p className={`text-2xl sm:text-4xl md:text-5xl font-extrabold leading-snug my-6 max-w-4xl ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
              "{currentPrompt.text}"
            </p>

            <div className="w-full max-w-md">
              <CardRatingBar prompt={currentPrompt} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={completeTurn}
              className="px-7 py-4 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-sm sm:text-base shadow-neon-pink flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <span>Done · Next Turn</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => pickNextPrompt(selectedType)}
              className="px-5 py-4 rounded-2xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-bold text-sm flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>Another {selectedType}</span>
            </button>

            <button
              type="button"
              onClick={advanceTurn}
              className="px-5 py-4 rounded-2xl border border-white/10 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-300 hover:text-white font-semibold text-sm flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
              <span>Pass / Skip</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
