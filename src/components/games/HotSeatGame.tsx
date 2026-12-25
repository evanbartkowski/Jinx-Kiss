import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect } from 'react';
import { PromptItem } from '../../types/game';
import { sessionService } from '../../services/sessionService';
import { CardRatingBar } from '../common/CardRatingBar';
import { ArrowRight, Flame, Clock, Play, Pause, RotateCw, RotateCcw, Check } from 'lucide-react';
import { soundEffects } from '../../utils/audio';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';

interface HotSeatGameProps {
  prompts: PromptItem[];
  players: string[];
}

const DEFAULT_SECONDS = 30;

export const HotSeatGame: React.FC<HotSeatGameProps> = ({ prompts, players }) => {
  const rollForLegendaryCard = useLegendaryDraw();
  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const first = prompts[0] || { id: 'hs-default', gameId: 'hot-seat', category: 'medium', text: 'Confess the most questionable thing currently in your search history.' };
    return rollForLegendaryCard(first, first.category, 'hot-seat', 0.02, first.playMode);
  });
  const [playerIndex, setPlayerIndex] = useState(0);
  const [seenPromptIds, setSeenPromptIds] = useState<Set<string>>(() => new Set([prompts[0]?.id].filter(Boolean) as string[]));
  const [timerSeconds, setTimerSeconds] = useState(DEFAULT_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [answeredStreak, setAnsweredStreak] = useState(0);
  const [forfeitCount, setForfeitCount] = useState(0);

  const activePlayer = players.length > 0 ? players[playerIndex % players.length] : null;
  const isLegendary = isPromptLegendary(activePrompt);

  useEffect(() => {
    if (activePrompt && isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  const drawNext = () => {
    setIsTimerRunning(false);
    setTimerSeconds(DEFAULT_SECONDS);
    let pool = prompts.filter((p) => !seenPromptIds.has(p.id));
    let nextSeen = new Set(seenPromptIds);
    if (pool.length === 0) {
      nextSeen.clear();
      pool = prompts;
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)] || prompts[0];
    nextSeen.add(chosen.id);
    setSeenPromptIds(nextSeen);
    sessionService.markCardSeen(`${chosen.playMode || 'in-person'}_hot-seat_${chosen.category}`, chosen.id);
    setActivePrompt(rollForLegendaryCard(chosen, chosen.category, 'hot-seat', 0.02, chosen.playMode));
    soundEffects.playCardFlip();
  };

  const handleAnswered = () => {
    setAnsweredStreak((s) => s + 1);
    soundEffects.playSuccess();
    drawNext();
  };

  const handleForfeit = () => {
    setForfeitCount((f) => f + 1);
    setAnsweredStreak(0);
    soundEffects.playBuzzer();
    drawNext();
  };

  const rotatePlayer = () => {
    soundEffects.playClick();
    if (players.length > 0) setPlayerIndex((prev) => (prev + 1) % players.length);
    setAnsweredStreak(0);
    setForfeitCount(0);
    drawNext();
  };

  useEffect(() => {
    if (!isTimerRunning) return;
    if (timerSeconds <= 0) {
      soundEffects.playBuzzer();
      setIsTimerRunning(false);
      return;
    }
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        const next = prev - 1;
        if (next > 0 && next <= 5) soundEffects.playTick();
        if (next <= 0) soundEffects.playBuzzer();
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerRunning, timerSeconds]);

  if (!activePrompt) return <RemovedPrompt onNext={drawNext} />;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-5 select-none">
      <div className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-950/80 border border-rose-500/50 text-rose-200">
        <Flame className="w-3.5 h-3.5 text-rose-400" />
        <span>In The Hot Seat</span>
      </div>

      <div className="text-center">
        <h2 className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
          <span className="text-rose-400">{activePlayer || 'Volunteer'}</span>
        </h2>
        <p className="text-xs text-zinc-300 mt-1 tabular-nums">
          Streak: {answeredStreak} answered · {forfeitCount} passed
        </p>
      </div>

      {/* Pressure Timer with Reset */}
      <div className="w-full max-w-md flex flex-col items-center gap-2">
        <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden border border-white/10">
          <div
            className={`h-full transition-all duration-1000 ${timerSeconds <= 5 ? 'bg-rose-600' : 'bg-rose-400'}`}
            style={{ width: `${(timerSeconds / DEFAULT_SECONDS) * 100}%` }}
          />
        </div>
        <div className="flex items-center justify-between w-full text-xs font-bold text-zinc-200">
          <span className="flex items-center gap-1.5 tabular-nums text-sm">
            <Clock className="w-4 h-4 text-rose-400" />
            {timerSeconds}s
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsTimerRunning(false);
                setTimerSeconds(DEFAULT_SECONDS);
              }}
              aria-label="Reset 30 second clock"
              className="p-1.5 rounded-lg bg-white/5 border border-white/15 hover:bg-white/10 text-zinc-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsTimerRunning((r) => !r)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 hover:border-white/30 text-white text-xs font-semibold"
            >
              {isTimerRunning ? <Pause className="w-3.5 h-3.5 text-amber-300" /> : <Play className="w-3.5 h-3.5 text-emerald-300" />}
              <span>{isTimerRunning ? 'Pause' : timerSeconds === 0 ? 'Restart' : 'Start 30s Clock'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Card */}
      <div
        key={activePrompt.id}
        className={`w-full min-h-[320px] sm:min-h-[420px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30' : 'border-rose-500/45 shadow-neon-rose'
        }`}
      >
        {isLegendary && <LegendaryCardBadge title={activePrompt.legendaryTitle} />}

        <p className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-white leading-snug my-6 max-w-4xl">
          "{activePrompt.text}"
        </p>

        <div className="w-full max-w-md">
          <CardRatingBar prompt={activePrompt} />
        </div>
      </div>

      <div className="w-full max-w-3xl flex flex-wrap items-center justify-center gap-3">
        {players.length > 1 && (
          <button
            type="button"
            onClick={rotatePlayer}
            className="px-5 py-3.5 rounded-2xl bg-white/5 border border-white/15 hover:border-white/30 text-zinc-200 text-sm font-bold flex items-center gap-2"
          >
            <RotateCw className="w-4 h-4 text-purple-300" />
            <span>Next Player</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleForfeit}
          className="px-6 py-3.5 rounded-2xl border border-amber-500/45 bg-amber-950/40 text-amber-200 font-bold text-sm"
        >
          Took Forfeit
        </button>

        <button
          type="button"
          onClick={handleAnswered}
          className="px-7 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm shadow-neon-rose flex items-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>Answered · Next</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
