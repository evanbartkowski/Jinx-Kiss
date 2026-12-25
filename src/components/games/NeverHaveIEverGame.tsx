import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect, useCallback } from 'react';
import { PromptItem } from '../../types/game';
import { CardRatingBar } from '../common/CardRatingBar';
import { useGameSettings } from '../../context/GameSettingsContext';
import { sessionService } from '../../services/sessionService';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { Heart, Check, X, RotateCcw, ArrowRight, Trophy } from 'lucide-react';

interface NeverHaveIEverGameProps {
  prompts: PromptItem[];
  players: string[];
}

export const NeverHaveIEverGame: React.FC<NeverHaveIEverGameProps> = ({ prompts, players }) => {
  const { isNonAlcoholic } = useGameSettings();
  const rollForLegendaryCard = useLegendaryDraw();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [usedIndices, setUsedIndices] = useState<number[]>([0]);
  const [playerLives, setPlayerLives] = useState<Record<string, number>>({});
  const [lastLifeUndo, setLastLifeUndo] = useState<{ player: string; prev: number } | null>(null);
  const [choice, setChoice] = useState<'have' | 'havent' | null>(null);
  const [haveCount, setHaveCount] = useState(0);
  const [haventCount, setHaventCount] = useState(0);

  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const initial = prompts[0] || {
      id: 'init-nhie',
      gameId: 'never-have-i-ever',
      category: 'medium',
      text: 'Never have I ever…',
    };
    return rollForLegendaryCard(initial, initial.category || 'medium', 'never-have-i-ever', 0.02, initial.playMode);
  });

  const isLegendary = isPromptLegendary(activePrompt);
  const isKids = isNonAlcoholic;

  useEffect(() => {
    const lives: Record<string, number> = {};
    players.forEach((p) => {
      lives[p] = 5;
    });
    setPlayerLives(lives);
  }, [players]);

  useEffect(() => {
    if (isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  const advanceCard = useCallback(() => {
    soundEffects.playCardFlip();
    setChoice(null);
    let nextIdx = Math.floor(Math.random() * prompts.length);
    if (usedIndices.length < prompts.length) {
      let guard = 0;
      while (usedIndices.includes(nextIdx) && guard < prompts.length) {
        nextIdx = (nextIdx + 1) % prompts.length;
        guard += 1;
      }
      setUsedIndices((prev) => [...prev, nextIdx]);
    } else {
      setUsedIndices([nextIdx]);
    }
    setCurrentIndex(nextIdx);
    const nextP = prompts[nextIdx] || prompts[0];
    sessionService.markCardSeen(`${nextP.playMode || 'in-person'}_never-have-i-ever_${nextP.category}`, nextP.id);
    const rolled = rollForLegendaryCard(nextP, nextP.category || 'medium', 'never-have-i-ever', 0.02, nextP?.playMode);
    setActivePrompt(rolled);
  }, [prompts, usedIndices, rollForLegendaryCard, setActivePrompt]);

  // Keyboard shortcuts: ArrowRight advances after responding
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || (e.key === ' ' && choice)) {
        e.preventDefault();
        advanceCard();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advanceCard, choice]);

  const handleResponse = (res: 'have' | 'havent') => {
    soundEffects.playVoteSubmit();
    setChoice(res);
    if (res === 'have') setHaveCount((c) => c + 1);
    else setHaventCount((c) => c + 1);
  };

  const deductLife = (playerName: string) => {
    const prevLives = playerLives[playerName] ?? 5;
    if (prevLives <= 0) return;
    soundEffects.playClick();
    setLastLifeUndo({ player: playerName, prev: prevLives });
    const nextLives = prevLives - 1;
    setPlayerLives((prev) => ({ ...prev, [playerName]: nextLives }));
    if (nextLives === 0) {
      soundEffects.playBuzzer();
      fireConfetti({ particleCount: 45, spread: 70, origin: { y: 0.5 }, colors: ['#EC4899', '#A855F7'] });
    }
  };

  const undoLife = () => {
    if (!lastLifeUndo) return;
    soundEffects.playClick();
    setPlayerLives((prev) => ({ ...prev, [lastLifeUndo.player]: lastLifeUndo.prev }));
    setLastLifeUndo(null);
  };

  const alivePlayers = players.filter((p) => (playerLives[p] ?? 5) > 0);
  const hasWinner = players.length >= 2 && alivePlayers.length === 1;

  if (!activePrompt) return <RemovedPrompt onNext={advanceCard} />;

  const actionHint = isKids
    ? 'Put one finger down if you have done it!'
    : isNonAlcoholic
    ? 'Take a sip of water/soda or drop a finger if you have!'
    : activePrompt?.playMode === 'online'
    ? 'Sip on cam, drop a finger, or confess in chat if you have!'
    : 'Drink, drop a finger, or confess if you have!';

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      {/* Winner Banner when 1 player remains */}
      {hasWinner && (
        <div className="w-full max-w-xl p-4 rounded-2xl bg-amber-950/60 border border-amber-400/60 flex items-center justify-center gap-3 text-amber-100 font-extrabold animate-scale-in">
          <Trophy className="w-5 h-5 text-amber-400" />
          <span>{alivePlayers[0]} wins Never Have I Ever!</span>
        </div>
      )}

      {/* Group Lives Bar (accessible real buttons + undo) */}
      {players.length > 0 && (
        <div className="w-full flex flex-col items-center gap-2">
          <div className="w-full flex items-center justify-center gap-2.5 flex-wrap py-3 px-4 rounded-2xl bg-zinc-900/85 border border-white/[0.08]">
            <span className="text-xs uppercase tracking-wider text-purple-300 font-bold">Lives:</span>
            {players.map((p) => {
              const lives = playerLives[p] ?? 5;
              const isOut = lives === 0;
              return (
                <button
                  type="button"
                  key={p}
                  onClick={() => deductLife(p)}
                  aria-label={`${p}: ${lives} lives left. Activate to remove one life.`}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all active:scale-95 cursor-pointer ${
                    isOut
                      ? 'bg-zinc-950/80 border-red-500/40 text-zinc-400 line-through'
                      : 'bg-black/50 border-white/15 hover:border-pink-500/60 text-zinc-100'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-bold">{p}</span>
                  <div className="flex gap-0.5" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Heart
                        key={i}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                          i < lives ? 'fill-pink-500 text-pink-500' : 'text-zinc-600'
                        }`}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
            {lastLifeUndo && (
              <button
                type="button"
                onClick={undoLife}
                className="px-3 py-2 rounded-xl border border-white/15 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Statement Card */}
      <div
        key={activePrompt.id}
        className={`w-full min-h-[320px] sm:min-h-[420px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary
            ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30'
            : 'border-brand-violet/45'
        }`}
      >
        <div className="flex items-center gap-2.5 flex-wrap justify-center">
          {isLegendary ? (
            <LegendaryCardBadge title={activePrompt.legendaryTitle || 'LEGENDARY CONFESSION'} size="lg" />
          ) : (
            <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-brand-violet/20 border border-brand-violet/60 text-violet-200">
              Never Have I Ever
            </span>
          )}
          <span className="text-xs text-zinc-300 font-semibold tabular-nums">
            Card {Math.min(usedIndices.length, prompts.length)} / {prompts.length}
          </span>
        </div>

        <p
          className={`text-2xl sm:text-4xl md:text-5xl font-extrabold leading-snug my-6 max-w-4xl ${
            isLegendary ? 'text-yellow-100' : 'text-white'
          }`}
        >
          "{activePrompt.text}"
        </p>

        <div className="flex flex-col items-center gap-2">
          <p className="text-xs sm:text-sm text-zinc-300 font-medium">{actionHint}</p>
          {(haveCount > 0 || haventCount > 0) && (
            <span className="text-xs text-purple-200 font-semibold tabular-nums">
              Session tally: {haveCount} I Have · {haventCount} I Haven&apos;t
            </span>
          )}
        </div>

        <div className="w-full max-w-md mt-4">
          <CardRatingBar prompt={activePrompt} />
        </div>
      </div>

      {/* Interactive "I Have" / "I Haven't" + Next Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        <button
          type="button"
          onClick={() => handleResponse('have')}
          disabled={!!choice}
          className={`flex-1 min-w-[140px] max-w-[230px] py-4 rounded-2xl border font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            choice === 'have'
              ? 'bg-pink-600 border-pink-400 text-white shadow-neon-pink'
              : 'bg-pink-950/40 border-pink-500/40 text-pink-200 hover:bg-pink-900/60 disabled:opacity-50'
          }`}
        >
          <Check className="w-5 h-5" />
          <span>I Have</span>
        </button>

        <button
          type="button"
          onClick={() => handleResponse('havent')}
          disabled={!!choice}
          className={`flex-1 min-w-[140px] max-w-[230px] py-4 rounded-2xl border font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            choice === 'havent'
              ? 'bg-emerald-600 border-emerald-400 text-white shadow-neon-green'
              : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/60 disabled:opacity-50'
          }`}
        >
          <X className="w-5 h-5" />
          <span>I Haven&apos;t</span>
        </button>

        <button
          type="button"
          onClick={advanceCard}
          className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-brand-violet hover:bg-purple-500 text-white font-extrabold text-sm sm:text-base shadow-neon-violet flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
        >
          <span>{choice ? 'Next Statement' : 'Skip'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
