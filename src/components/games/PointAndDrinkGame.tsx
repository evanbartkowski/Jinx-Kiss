import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect, useRef } from 'react';
import { PromptItem } from '../../types/game';
import { useGameSettings } from '../../context/GameSettingsContext';
import { sessionService } from '../../services/sessionService';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { ArrowRight, Crosshair, Trophy, RotateCcw } from 'lucide-react';

interface PointAndDrinkGameProps {
  prompts: PromptItem[];
  players: string[];
}

export const PointAndDrinkGame: React.FC<PointAndDrinkGameProps> = ({ prompts, players }) => {
  const { selectedCategory, isNonAlcoholic } = useGameSettings();
  const rollForLegendaryCard = useLegendaryDraw();
  const intervalRef = useRef<number | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [tallies, setTallies] = useState<Record<string, number>>({});
  const [isRevealed, setIsRevealed] = useState(false);
  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const initial = prompts[0] || {
      id: 'init-pad',
      gameId: 'point-and-drink',
      category: 'medium',
      text: 'Point and Drink…',
    };
    return rollForLegendaryCard(initial, initial.category || 'medium', 'point-and-drink', 0.02, initial.playMode);
  });

  const isLegendary = isPromptLegendary(activePrompt);
  const hasPlayers = players.length >= 2;
  const isKids = isNonAlcoholic;
  const penaltyText = isKids
    ? 'silly forfeit'
    : isNonAlcoholic
    ? 'sip of soda or water'
    : 'drink penalty';

  useEffect(() => {
    if (isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    };
  }, []);

  const startCountdown = () => {
    if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    setCountdown(3);
    setIsRevealed(false);
    setTallies({});

    let count = 3;
    soundEffects.playTick();
    intervalRef.current = window.setInterval(() => {
      count -= 1;
      if (count > 0) {
        soundEffects.playTick();
        setCountdown(count);
      } else {
        if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
        intervalRef.current = null;
        soundEffects.playSuccess();
        setCountdown(0);
        setIsRevealed(true);
        fireConfetti({ particleCount: 28, spread: 55, origin: { y: 0.6 }, colors: ['#EC4899', '#A855F7'] });
      }
    }, 750);
  };

  const addVote = (player: string) => {
    soundEffects.playClick();
    setTallies((prev) => ({ ...prev, [player]: (prev[player] || 0) + 1 }));
  };

  const undoVote = (player: string, e: React.MouseEvent) => {
    e.stopPropagation();
    soundEffects.playClick();
    setTallies((prev) => ({ ...prev, [player]: Math.max(0, (prev[player] || 0) - 1) }));
  };

  const nextCard = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    soundEffects.playCardFlip();
    setIsRevealed(false);
    setCountdown(null);
    setTallies({});
    const nextIdx = (currentIndex + 1) % prompts.length;
    setCurrentIndex(nextIdx);
    const nextP = prompts[nextIdx] || prompts[0];
    sessionService.markCardSeen(`${nextP.playMode || 'in-person'}_point-and-drink_${nextP.category}`, nextP.id);
    setActivePrompt(rollForLegendaryCard(nextP, nextP.category || 'medium', 'point-and-drink', 0.02, nextP?.playMode));
  };

  const sortedWinners = Object.entries(tallies).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const leader = sortedWinners[0];

  if (!activePrompt) return <RemovedPrompt onNext={nextCard} />;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      <div className="flex items-center gap-2.5 flex-wrap justify-center">
        {isLegendary ? (
          <LegendaryCardBadge title={activePrompt.legendaryTitle || 'LEGENDARY POINT'} size="lg" />
        ) : (
          <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-pink-950/60 border border-pink-500/50 text-pink-200 tabular-nums">
            {isKids ? 'Point & Vote' : isNonAlcoholic ? 'Point & Sip (NA)' : 'Point & Drink'} · {currentIndex + 1}/{prompts.length}
          </span>
        )}
      </div>

      <div
        key={activePrompt.id}
        className={`w-full min-h-[320px] sm:min-h-[420px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30' : 'border-pink-500/45'
        }`}
      >
        <p className={`text-2xl sm:text-4xl md:text-5xl font-extrabold leading-snug my-6 max-w-4xl ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
          "{activePrompt.text}"
        </p>

        {countdown !== null && countdown > 0 && (
          <div className="text-6xl sm:text-8xl font-extrabold text-pink-400 animate-ping my-3 tabular-nums">
            {countdown}
          </div>
        )}

        {countdown === 0 && (
          hasPlayers && leader ? (
            <div className="animate-scale-in p-4 rounded-2xl bg-pink-950/80 border border-pink-500/50 flex items-center gap-3">
              <Trophy className="w-6 h-6 text-pink-300 shrink-0" />
              <div className="text-left">
                <span className="text-xs font-bold text-pink-200 uppercase block">Takes the {penaltyText}</span>
                <span className="text-xl font-extrabold text-white">{leader[0]} ({leader[1]} {leader[1] === 1 ? 'finger' : 'fingers'})</span>
              </div>
            </div>
          ) : (
            <div className="animate-scale-in p-4 rounded-2xl bg-pink-950/80 border border-pink-500/50 text-center">
              <span className="text-2xl font-extrabold text-white block mb-1">POINT NOW!</span>
              <span className="text-xs sm:text-sm text-pink-200">Most fingers pointed takes the {penaltyText}.</span>
            </div>
          )
        )}

        <div className="w-full max-w-md mt-4">
          <CardRatingBar prompt={activePrompt} />
        </div>
      </div>

      {countdown === null && (
        <div className="flex items-center gap-3 flex-wrap justify-center">
          <button
            type="button"
            onClick={startCountdown}
            className="px-8 py-4 rounded-2xl bg-pink-600 hover:bg-pink-500 text-white font-extrabold text-base shadow-neon-pink flex items-center gap-2.5 active:scale-95 transition-all cursor-pointer"
          >
            <Crosshair className="w-5 h-5" />
            <span>Start 3-2-1 Countdown</span>
          </button>
          <button
            type="button"
            onClick={nextCard}
            className="px-6 py-4 rounded-2xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-semibold text-sm"
          >
            Skip
          </button>
        </div>
      )}

      {isRevealed && (
        <div className="w-full flex flex-col items-center gap-4 animate-fade-in">
          {hasPlayers && (
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-4xl">
              {players.map((player) => {
                const count = tallies[player] || 0;
                return (
                  <div key={player} className="relative rounded-2xl glass-panel border border-white/15 p-3 flex flex-col items-center gap-1">
                    <button
                      type="button"
                      onClick={() => addVote(player)}
                      className="w-full flex flex-col items-center gap-1 active:scale-95 transition-transform"
                    >
                      <span className="text-sm font-bold text-white truncate max-w-full">{player}</span>
                      <span className="text-xs font-extrabold text-pink-300 tabular-nums">{count} {count === 1 ? 'finger' : 'fingers'}</span>
                    </button>
                    {count > 0 && (
                      <button
                        type="button"
                        onClick={(e) => undoVote(player, e)}
                        aria-label={`Remove one vote for ${player}`}
                        className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/50 text-zinc-300 hover:text-white"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={nextCard}
            className="px-10 py-4 rounded-2xl bg-pink-600 hover:bg-pink-500 text-white font-extrabold text-base shadow-neon-pink flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
          >
            <span>Next Prompt</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};
