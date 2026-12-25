import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useMemo } from 'react';
import { PromptItem } from '../../types/game';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { sessionService } from '../../services/sessionService';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { useGameSettings } from '../../context/GameSettingsContext';
import { formatPromptText, getDynamicPromptFontClass } from '../../utils/promptTemplates';
import {
  ArrowRight,
  RotateCw,
  ShieldCheck,
  Flame,
  Sparkles,
  Dices,
  Lock,
  Trophy,
  Crown,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';

interface TruthOrDareGameProps {
  prompts: PromptItem[];
  players: string[];
}

interface PlayerStat {
  points: number;
  truths: number;
  dares: number;
  chickens: number;
  passes: number;
}

const EMPTY_STAT: PlayerStat = { points: 0, truths: 0, dares: 0, chickens: 0, passes: 0 };

export const TruthOrDareGame: React.FC<TruthOrDareGameProps> = ({ prompts, players }) => {
  const { isNonAlcoholic, playMode } = useGameSettings();
  const rollForLegendaryCard = useLegendaryDraw();

  const [selectedType, setSelectedType] = useState<'truth' | 'dare'>('truth');
  const [currentPrompt, setCurrentPrompt] = useLivePromptState<PromptItem | null>(null);
  const [flipSeq, setFlipSeq] = useState(0);

  // Separate seen pools so exhausting Truths never wipes Dares (and vice versa)
  const [usedTruthIds, setUsedTruthIds] = useState<Set<string>>(new Set());
  const [usedDareIds, setUsedDareIds] = useState<Set<string>>(new Set());

  const [playerIndex, setPlayerIndex] = useState(0);
  const [streakLockEnabled, setStreakLockEnabled] = useState(false);
  const [truthStreaks, setTruthStreaks] = useState<Record<string, number>>({});
  const [showScoreboard, setShowScoreboard] = useState(true);
  const [stats, setStats] = useState<Record<string, PlayerStat>>({});
  const [lastOutcomeNote, setLastOutcomeNote] = useState<string | null>(null);
  const [roundCount, setRoundCount] = useState(1);

  const truths = useMemo(() => prompts.filter((p) => p.type === 'truth'), [prompts]);
  const dares = useMemo(() => prompts.filter((p) => p.type === 'dare'), [prompts]);

  const activePlayer = players.length > 0 ? players[playerIndex % players.length] : null;
  const streakKey = activePlayer || '__solo__';
  const currentTruthStreak = truthStreaks[streakKey] || 0;
  const isTruthLocked = streakLockEnabled && currentTruthStreak >= 2 && dares.length > 0;

  const chickenForfeitText = isNonAlcoholic
    ? 'Do 10 jumping jacks or answer a bonus Truth'
    : 'Take a sip or do 10 jumping jacks';

  const pickNextPrompt = (requestedType: 'truth' | 'dare') => {
    const type = requestedType === 'truth' && isTruthLocked ? 'dare' : requestedType;
    const pool = type === 'truth' ? truths : dares;
    if (pool.length === 0) return;

    setSelectedType(type);
    setLastOutcomeNote(null);

    const usedSet = type === 'truth' ? usedTruthIds : usedDareIds;
    const setUsedSet = type === 'truth' ? setUsedTruthIds : setUsedDareIds;
    const available = pool.filter((p) => !usedSet.has(p.id));

    let chosen: PromptItem;
    if (available.length > 0) {
      chosen = available[Math.floor(Math.random() * available.length)];
      setUsedSet((prev) => new Set(prev).add(chosen.id));
    } else {
      chosen = pool[Math.floor(Math.random() * pool.length)];
      setUsedSet(new Set([chosen.id]));
    }

    sessionService.markCardSeen(`${chosen.playMode || playMode || 'in-person'}_truth-or-dare_${chosen.category}`, chosen.id);
    const rolled = rollForLegendaryCard(chosen, chosen.category || 'medium', 'truth-or-dare', 0.02, chosen.playMode || playMode);

    // Instant tactile flip with zero artificial setTimeout lag
    setCurrentPrompt(rolled);
    setFlipSeq((n) => n + 1);
    if (isPromptLegendary(rolled)) triggerLegendaryCardEffects(rolled);
    else soundEffects.playCardFlip();
  };

  const handleSurpriseMe = () => {
    soundEffects.playClick();
    if (truths.length === 0 && dares.length === 0) return;
    if (truths.length === 0 || isTruthLocked) {
      pickNextPrompt('dare');
      return;
    }
    if (dares.length === 0) {
      pickNextPrompt('truth');
      return;
    }
    pickNextPrompt(Math.random() < 0.5 ? 'truth' : 'dare');
  };

  const recordOutcome = (outcome: 'done' | 'chicken' | 'free-pass') => {
    // Update streak tracking
    setTruthStreaks((prev) => {
      if (outcome === 'done' && selectedType === 'truth') {
        return { ...prev, [streakKey]: (prev[streakKey] || 0) + 1 };
      }
      if (selectedType === 'dare') {
        return { ...prev, [streakKey]: 0 };
      }
      return prev;
    });

    if (activePlayer) {
      setStats((prev) => {
        const cur = prev[activePlayer] || EMPTY_STAT;
        if (outcome === 'done') {
          const pts = selectedType === 'dare' ? 2 : 1;
          return {
            ...prev,
            [activePlayer]: {
              ...cur,
              points: cur.points + pts,
              truths: cur.truths + (selectedType === 'truth' ? 1 : 0),
              dares: cur.dares + (selectedType === 'dare' ? 1 : 0),
            },
          };
        }
        if (outcome === 'chicken') {
          return {
            ...prev,
            [activePlayer]: { ...cur, points: cur.points - 1, chickens: cur.chickens + 1 },
          };
        }
        return {
          ...prev,
          [activePlayer]: { ...cur, passes: cur.passes + 1 },
        };
      });
    }

    if (outcome === 'done') {
      if (selectedType === 'dare') {
        fireConfetti({
          particleCount: 35,
          spread: 60,
          origin: { y: 0.7 },
          colors: ['#A855F7', '#FF4DA6'],
        });
      }
      soundEffects.playSuccess();
      setLastOutcomeNote(
        activePlayer ? `${activePlayer} earned +${selectedType === 'dare' ? 2 : 1} pt${selectedType === 'dare' ? 's' : ''}!` : null
      );
    } else if (outcome === 'chicken') {
      soundEffects.playBuzzer();
      setLastOutcomeNote(`Chicken Out! Forfeit: ${chickenForfeitText}.`);
    } else {
      soundEffects.playClick();
      setLastOutcomeNote('Free comfort pass — no penalty, zero shame.');
    }

    if (players.length > 0) setPlayerIndex((prev) => (prev + 1) % players.length);
    setRoundCount((r) => r + 1);
    setCurrentPrompt(null);
  };

  const resetScoreboard = () => {
    soundEffects.playClick();
    setStats({});
    setTruthStreaks({});
    setRoundCount(1);
    setLastOutcomeNote(null);
  };

  const isLegendary = isPromptLegendary(currentPrompt);
  const displayText = currentPrompt
    ? formatPromptText(currentPrompt.text, {
        players,
        activePlayer,
        playMode,
        seed: `${currentPrompt.id}-${flipSeq}`,
      })
    : '';
  const promptFontClass = getDynamicPromptFontClass(displayText, 'hero');

  const rankedPlayers = useMemo(() => {
    return players
      .map((name) => ({ name, ...(stats[name] || EMPTY_STAT) }))
      .sort((a, b) => b.points - a.points || b.dares - a.dares);
  }, [players, stats]);

  const topScore = rankedPlayers.length > 0 ? rankedPlayers[0].points : 0;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-5 select-none">
      {/* Turn Header & Round Pill */}
      <div className="w-full flex flex-col items-center gap-2 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-xs font-bold text-zinc-200 tabular-nums">
            Round {roundCount}
          </span>

          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setStreakLockEnabled((v) => !v);
            }}
            aria-pressed={streakLockEnabled}
            className={`px-3 py-1 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              streakLockEnabled
                ? 'bg-amber-950/75 border-amber-400/70 text-amber-200'
                : 'bg-white/[0.04] border-white/15 text-zinc-300 hover:text-white'
            }`}
          >
            <Lock className="w-3 h-3" />
            <span>Streak Lock: {streakLockEnabled ? 'ON (Max 2 Truths)' : 'OFF'}</span>
          </button>

          {players.length > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setShowScoreboard((s) => !s);
              }}
              aria-expanded={showScoreboard}
              className={`px-3 py-1 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                showScoreboard
                  ? 'bg-purple-950/70 border-purple-400/60 text-purple-200'
                  : 'bg-white/[0.04] border-white/15 text-zinc-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3 h-3" />
              <span>{showScoreboard ? 'Hide Scores' : 'Show Scores'}</span>
            </button>
          )}
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-1">
          {activePlayer ? `${activePlayer}'s Turn` : "Next Person's Turn"}
        </h2>

        {lastOutcomeNote && !currentPrompt && (
          <div className="px-4 py-1.5 rounded-full bg-white/[0.07] border border-white/15 text-xs sm:text-sm font-semibold text-zinc-100">
            {lastOutcomeNote}
          </div>
        )}

        {!currentPrompt && isTruthLocked && (
          <div className="px-4 py-1.5 rounded-full bg-rose-950/80 border border-rose-400/60 text-rose-100 text-xs font-bold flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-rose-300" />
            <span>{currentTruthStreak} Truths in a row — Streak Lock forces a Dare this turn!</span>
          </div>
        )}

        {!currentPrompt && !streakLockEnabled && currentTruthStreak >= 2 && (
          <div className="px-4 py-1.5 rounded-full bg-amber-950/70 border border-amber-400/50 text-amber-200 text-xs font-bold">
            {currentTruthStreak} Truths in a row — bold enough to flip to Dare (+2 pts)?
          </div>
        )}
      </div>

      {/* Optional Scoreboard (only when player names are added) */}
      {players.length > 0 && showScoreboard && (
        <div className="w-full p-3.5 sm:p-4 rounded-2xl glass-panel border border-white/10">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" /> Scoreboard
              <span className="text-[11px] font-normal text-zinc-400 hidden sm:inline">
                (Truth +1 · Dare +2 · Pass 0 · Chicken -1)
              </span>
            </span>
            <button
              type="button"
              onClick={resetScoreboard}
              className="text-[11px] font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {rankedPlayers.map((p) => {
              const isCurrent = p.name === activePlayer;
              const isLeader = p.points === topScore && topScore > 0;
              return (
                <div
                  key={p.name}
                  className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 tabular-nums transition-all ${
                    isCurrent
                      ? 'bg-brand-pink/20 border-brand-pink/60 text-white'
                      : 'bg-white/[0.03] border-white/10 text-zinc-200'
                  }`}
                >
                  {isLeader && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  <span className="font-bold">{p.name}</span>
                  <span className="font-extrabold text-pink-300">{p.points} pts</span>
                  <span className="text-[11px] text-zinc-400">
                    {p.truths}T · {p.dares}D
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Choice View vs Active Card View */}
      {!currentPrompt ? (
        <div className="w-full flex flex-col items-center gap-4">
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-7 my-1 card-deal">
            <button
              type="button"
              onClick={() => pickNextPrompt('truth')}
              disabled={truths.length === 0 || isTruthLocked}
              className="group p-8 sm:p-12 min-h-[220px] sm:min-h-[340px] rounded-3xl glass-panel border border-brand-pink/45 hover:border-brand-pink flex flex-col items-center justify-between text-center transition-all duration-200 hover:-translate-y-1 active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-brand-pink/20 border border-brand-pink/50 flex items-center justify-center text-brand-pink group-hover:scale-105 transition-transform">
                {isTruthLocked ? <Lock className="w-8 h-8 sm:w-10 sm:h-10" /> : <Sparkles className="w-8 h-8 sm:w-10 sm:h-10" />}
              </div>

              <div className="my-3">
                <h3 className="text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-wider">Truth</h3>
                <p className="text-xs sm:text-sm text-zinc-300 mt-2 max-w-xs leading-relaxed">
                  {isTruthLocked
                    ? 'Locked by Streak Lock — take a Dare to unlock!'
                    : 'Confess unfiltered secrets, wild memories, and honest answers.'}
                </p>
              </div>

              <span className="text-xs font-bold text-pink-200 bg-pink-950/80 border border-pink-500/45 px-4 py-1.5 rounded-full tabular-nums">
                +1 pt · {truths.length} Truths
              </span>
            </button>

            <button
              type="button"
              onClick={() => pickNextPrompt('dare')}
              disabled={dares.length === 0}
              className="group p-8 sm:p-12 min-h-[220px] sm:min-h-[340px] rounded-3xl glass-panel border border-brand-violet/45 hover:border-brand-violet flex flex-col items-center justify-between text-center transition-all duration-200 hover:-translate-y-1 active:scale-95 cursor-pointer disabled:opacity-40"
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-brand-violet/20 border border-brand-violet/50 flex items-center justify-center text-purple-300 group-hover:scale-105 transition-transform">
                <Flame className="w-8 h-8 sm:w-10 sm:h-10" />
              </div>

              <div className="my-3">
                <h3 className="text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-wider">Dare</h3>
                <p className="text-xs sm:text-sm text-zinc-300 mt-2 max-w-xs leading-relaxed">
                  Take bold challenges and high-energy group dares for double points.
                </p>
              </div>

              <span className="text-xs font-bold text-purple-200 bg-purple-950/80 border border-purple-500/45 px-4 py-1.5 rounded-full tabular-nums">
                +2 pts · {dares.length} Dares
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSurpriseMe}
            className="px-6 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/20 text-white font-bold text-sm flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
          >
            <Dices className="w-4 h-4 text-amber-400" />
            <span>{isTruthLocked ? 'Roll Dare' : 'Surprise Me (Coin Flip)'}</span>
          </button>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center gap-5">
          <div
            key={`${currentPrompt.id}-${flipSeq}`}
            className={`w-full min-h-[280px] sm:min-h-[390px] p-6 sm:p-10 md:p-14 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-flip-in ${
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
                  {selectedType} · +{selectedType === 'dare' ? 2 : 1} pt{selectedType === 'dare' ? 's' : ''}
                </span>
              )}
              {currentPrompt.authorUsername && (
                <span className="text-xs text-zinc-300">by @{currentPrompt.authorUsername}</span>
              )}
            </div>

            <p className={`${promptFontClass} font-extrabold leading-snug my-6 max-w-4xl ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
              &ldquo;{displayText}&rdquo;
            </p>

            <div className="w-full max-w-md space-y-2.5">
              <p className="text-[11px] text-zinc-400">
                Chicken Out forfeit: <span className="text-zinc-200 font-semibold">{chickenForfeitText}</span>
              </p>
              <CardRatingBar prompt={currentPrompt} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => recordOutcome('done')}
              className="px-6 sm:px-7 py-3.5 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-sm sm:text-base shadow-neon-pink flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <span>Did It (+{selectedType === 'dare' ? 2 : 1})</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => recordOutcome('chicken')}
              className="px-4 sm:px-5 py-3.5 rounded-2xl bg-amber-950/70 hover:bg-amber-900/80 border border-amber-500/50 text-amber-200 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Chicken Out ({players.length > 0 ? '-1' : 'Forfeit'})</span>
            </button>

            <button
              type="button"
              onClick={() => recordOutcome('free-pass')}
              className="px-4 sm:px-5 py-3.5 rounded-2xl border border-emerald-500/40 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-200 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Free Pass (0)</span>
            </button>

            <button
              type="button"
              onClick={() => pickNextPrompt(selectedType)}
              className="px-4 py-3.5 rounded-2xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>Another</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
