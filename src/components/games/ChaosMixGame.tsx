import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect } from 'react';
import { PromptItem } from '../../types/game';
import { GAMES_CONFIG } from '../../data/gamesConfig';
import { sessionService } from '../../services/sessionService';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import {
  Shuffle,
  ArrowRight,
  Flame,
  Sparkles,
  SplitSquareVertical,
  Zap,
  Disc3,
  Flag,
  Wine,
  Crosshair,
  Users,
  EyeOff,
  ThumbsUp,
  ThumbsDown,
  HelpCircle,
} from 'lucide-react';

interface ChaosMixGameProps {
  prompts: PromptItem[];
  players: string[];
}

export const ChaosMixGame: React.FC<ChaosMixGameProps> = ({ prompts, players }) => {
  const rollForLegendaryCard = useLegendaryDraw();
  const [seenPromptIds, setSeenPromptIds] = useState<Set<string>>(new Set());
  const [currentPrompt, setCurrentPrompt] = useLivePromptState<PromptItem | null>(() => {
    if (prompts.length === 0) return null;
    const chosen = prompts[Math.floor(Math.random() * prompts.length)];
    return rollForLegendaryCard(chosen, chosen.category, 'chaos-mix', 0.02, chosen.playMode);
  });
  const [playerIndex, setPlayerIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [roundNumber, setRoundNumber] = useState(1);

  const activePlayer = players.length > 0 ? players[playerIndex % players.length] : null;

  const nextCard = () => {
    setSelectedChoice(null);
    let pool = prompts.filter((p) => !seenPromptIds.has(p.id));
    let nextSeen = new Set(seenPromptIds);
    if (pool.length === 0) {
      nextSeen.clear();
      pool = prompts;
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)] || prompts[0];
    nextSeen.add(chosen.id);
    setSeenPromptIds(nextSeen);
    sessionService.markCardSeen(`${chosen.playMode || 'in-person'}_chaos-mix_${chosen.category}`, chosen.id);
    setCurrentPrompt(rollForLegendaryCard(chosen, chosen.category, 'chaos-mix', 0.02, chosen.playMode));
    setRoundNumber((prev) => prev + 1);
    soundEffects.playCardFlip();
    if (players.length > 0) setPlayerIndex((prev) => (prev + 1) % players.length);
  };

  useEffect(() => {
    if (currentPrompt && isPromptLegendary(currentPrompt)) {
      triggerLegendaryCardEffects(currentPrompt);
    }
  }, [currentPrompt?.id, currentPrompt?.isLegendary]);

  const handleVote = (choice: string) => {
    if (selectedChoice) return;
    setSelectedChoice(choice);
    soundEffects.playVoteSubmit();
  };

  if (!currentPrompt) return <RemovedPrompt onNext={nextCard} />;

  const isLegendary = isPromptLegendary(currentPrompt);
  const originId = currentPrompt.originGameId || currentPrompt.gameId;
  const originMeta = GAMES_CONFIG[originId] || GAMES_CONFIG['truth-or-dare'];

  const getOriginIcon = (iconName: string) => {
    const props = { className: 'w-4 h-4' };
    switch (iconName) {
      case 'Flame': return <Flame {...props} />;
      case 'Sparkles': return <Sparkles {...props} />;
      case 'SplitSquareVertical': return <SplitSquareVertical {...props} />;
      case 'Zap': return <Zap {...props} />;
      case 'Disc3': return <Disc3 {...props} />;
      case 'Flag': return <Flag {...props} />;
      case 'Wine': return <Wine {...props} />;
      case 'Crosshair': return <Crosshair {...props} />;
      case 'Users': return <Users {...props} />;
      case 'EyeOff': return <EyeOff {...props} />;
      default: return <Shuffle {...props} />;
    }
  };

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      <div className="flex items-center gap-2.5 flex-wrap justify-center">
        <div
          className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border"
          style={{
            color: originMeta.themeColor,
            backgroundColor: `${originMeta.themeColor}18`,
            borderColor: `${originMeta.themeColor}50`,
          }}
        >
          {getOriginIcon(originMeta.iconName)}
          <span>{originMeta.title}</span>
        </div>

        <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-zinc-900 border border-white/15 text-zinc-200 tabular-nums">
          Round {roundNumber} · {Math.max(0, prompts.length - seenPromptIds.size)} left
        </span>

        {activePlayer && (
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 text-white">
            {activePlayer}&apos;s Turn
          </span>
        )}
      </div>

      <div
        key={currentPrompt.id}
        className={`w-full min-h-[340px] sm:min-h-[440px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30' : ''
        }`}
        style={isLegendary ? undefined : { borderColor: `${originMeta.themeColor}50` }}
      >
        {isLegendary && <LegendaryCardBadge title={currentPrompt.legendaryTitle} />}

        {currentPrompt.type && (
          <span
            className={`px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
              currentPrompt.type === 'truth'
                ? 'bg-pink-950/70 border-pink-500/50 text-pink-200'
                : 'bg-purple-950/70 border-purple-500/50 text-purple-200'
            }`}
          >
            {currentPrompt.type}
          </span>
        )}

        <p className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-white leading-snug my-6 max-w-4xl">
          "{currentPrompt.text}"
        </p>

        <div className="w-full max-w-2xl">
          {/* Would You Rather */}
          {currentPrompt.optionA && currentPrompt.optionB && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-3">
              <button
                type="button"
                disabled={!!selectedChoice}
                onClick={() => handleVote('A')}
                className={`p-4 rounded-2xl border text-sm font-bold transition-all ${
                  selectedChoice === 'A'
                    ? 'border-cyan-400 bg-cyan-950/60 text-cyan-100'
                    : 'border-white/15 bg-black/40 text-zinc-100 hover:border-cyan-400/60 disabled:opacity-60'
                }`}
              >
                A: {currentPrompt.optionA}
              </button>
              <button
                type="button"
                disabled={!!selectedChoice}
                onClick={() => handleVote('B')}
                className={`p-4 rounded-2xl border text-sm font-bold transition-all ${
                  selectedChoice === 'B'
                    ? 'border-pink-400 bg-pink-950/60 text-pink-100'
                    : 'border-white/15 bg-black/40 text-zinc-100 hover:border-pink-400/60 disabled:opacity-60'
                }`}
              >
                B: {currentPrompt.optionB}
              </button>
            </div>
          )}

          {/* Red Flag / Green Flag */}
          {originId === 'red-flag-green-flag' && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 my-3">
              <button
                type="button"
                disabled={!!selectedChoice}
                onClick={() => handleVote('red')}
                className={`px-5 py-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'red' ? 'bg-red-600 border-red-400 text-white' : 'border-red-500/40 bg-red-950/40 text-red-200 disabled:opacity-60'
                }`}
              >
                <Flag className="w-4 h-4 fill-current" /> Red Flag
              </button>
              <button
                type="button"
                disabled={!!selectedChoice}
                onClick={() => handleVote('green')}
                className={`px-5 py-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'green' ? 'bg-emerald-600 border-emerald-400 text-white' : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200 disabled:opacity-60'
                }`}
              >
                <Flag className="w-4 h-4 fill-current" /> Green Flag
              </button>
              <button
                type="button"
                disabled={!!selectedChoice}
                onClick={() => handleVote('depends')}
                className={`px-5 py-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'depends' ? 'bg-amber-600 border-amber-400 text-white' : 'border-amber-500/40 bg-amber-950/40 text-amber-200 disabled:opacity-60'
                }`}
              >
                <HelpCircle className="w-4 h-4" /> It Depends
              </button>
            </div>
          )}

          {/* Hot Takes */}
          {originId === 'hot-takes' && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 my-3">
              <button
                type="button"
                disabled={!!selectedChoice}
                onClick={() => handleVote('agree')}
                className={`px-6 py-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'agree' ? 'bg-emerald-600 border-emerald-400 text-white' : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200 disabled:opacity-60'
                }`}
              >
                <ThumbsUp className="w-4 h-4" /> Agree
              </button>
              <button
                type="button"
                disabled={!!selectedChoice}
                onClick={() => handleVote('disagree')}
                className={`px-6 py-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'disagree' ? 'bg-red-600 border-red-400 text-white' : 'border-red-500/40 bg-red-950/40 text-red-200 disabled:opacity-60'
                }`}
              >
                <ThumbsDown className="w-4 h-4" /> Disagree
              </button>
            </div>
          )}

          {currentPrompt.forfeit && (
            <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/35 text-xs sm:text-sm text-amber-100 font-semibold my-2">
              Forfeit: {currentPrompt.forfeit}
            </div>
          )}

          {currentPrompt.discussionPrompt && (
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs sm:text-sm text-zinc-200 my-2">
              Discuss: {currentPrompt.discussionPrompt}
            </div>
          )}

          <div className="w-full max-w-md mx-auto mt-3">
            <CardRatingBar prompt={currentPrompt} />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={nextCard}
        className="px-9 py-4 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-base shadow-neon-pink flex items-center gap-2 active:scale-95 transition-all"
      >
        <span>Next Chaos Card</span>
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
};
