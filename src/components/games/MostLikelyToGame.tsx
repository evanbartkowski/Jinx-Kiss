import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect } from 'react';
import { PromptItem } from '../../types/game';
import { sessionService } from '../../services/sessionService';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { ArrowRight, Users, Trophy, RotateCcw, EyeOff, Eye } from 'lucide-react';

interface MostLikelyToGameProps {
  prompts: PromptItem[];
  players: string[];
}

export const MostLikelyToGame: React.FC<MostLikelyToGameProps> = ({ prompts, players }) => {
  const rollForLegendaryCard = useLegendaryDraw();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [secretMode, setSecretMode] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const initial = prompts[0] || {
      id: 'init-mlt',
      gameId: 'most-likely-to',
      category: 'medium',
      text: 'Most likely to…',
    };
    return rollForLegendaryCard(initial, initial.category || 'medium', 'most-likely-to', 0.02, initial.playMode);
  });

  const isLegendary = isPromptLegendary(activePrompt);
  const hasPlayers = players.length >= 2;

  useEffect(() => {
    if (isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  const handleCastVote = (player: string) => {
    soundEffects.playClick();
    setVotes((prev) => ({ ...prev, [player]: (prev[player] || 0) + 1 }));
  };

  const handleUndoVote = (player: string) => {
    soundEffects.playClick();
    setVotes((prev) => ({ ...prev, [player]: Math.max(0, (prev[player] || 0) - 1) }));
  };

  const handleReveal = () => {
    setIsRevealed(true);
    soundEffects.playSuccess();
    fireConfetti({ particleCount: 38, spread: 65, origin: { y: 0.6 }, colors: ['#F43F5E', '#A855F7', '#EC4899'] });
  };

  const handleNext = () => {
    soundEffects.playCardFlip();
    setIsRevealed(false);
    setVotes({});
    const nextIdx = (currentIndex + 1) % prompts.length;
    setCurrentIndex(nextIdx);
    const nextP = prompts[nextIdx] || prompts[0];
    sessionService.markCardSeen(`${nextP.playMode || 'in-person'}_most-likely-to_${nextP.category}`, nextP.id);
    setActivePrompt(rollForLegendaryCard(nextP, nextP.category || 'medium', 'most-likely-to', 0.02, nextP?.playMode));
  };

  const totalVotes = Object.values(votes).reduce((sum, v) => sum + v, 0);
  const sortedLeaderboard = Object.entries(votes).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const leader = sortedLeaderboard[0];

  if (!activePrompt) return <RemovedPrompt onNext={handleNext} />;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      <div className="flex items-center gap-2.5 flex-wrap justify-center">
        {isLegendary ? (
          <LegendaryCardBadge title={activePrompt.legendaryTitle || 'LEGENDARY CONSENSUS'} size="lg" />
        ) : (
          <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-950/60 border border-rose-500/50 text-rose-200 flex items-center gap-2 tabular-nums">
            <Users className="w-3.5 h-3.5" />
            <span>Superlative Ballot · {currentIndex + 1}/{prompts.length}</span>
          </span>
        )}
        {hasPlayers && (
          <button
            type="button"
            onClick={() => setSecretMode((v) => !v)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold border border-white/15 bg-zinc-900 text-zinc-200 hover:text-white flex items-center gap-1.5"
          >
            {secretMode ? <EyeOff className="w-3.5 h-3.5 text-purple-300" /> : <Eye className="w-3.5 h-3.5 text-zinc-300" />}
            <span>{secretMode ? 'Secret Ballot ON' : 'Open Ballot'}</span>
          </button>
        )}
      </div>

      <div
        key={activePrompt.id}
        className={`w-full min-h-[320px] sm:min-h-[420px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30' : 'border-rose-500/45'
        }`}
      >
        <p className={`text-2xl sm:text-4xl md:text-5xl font-extrabold leading-snug my-6 max-w-4xl ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
          "{activePrompt.text}"
        </p>

        {isRevealed && leader && (
          <div className="animate-scale-in p-4 rounded-2xl bg-rose-950/80 border border-rose-500/50 flex items-center gap-3 w-full max-w-md">
            <Trophy className="w-6 h-6 text-rose-300 shrink-0" />
            <div className="text-left min-w-0 flex-1">
              <span className="text-xs font-bold text-rose-200 uppercase block">Superlative Winner</span>
              <span className="text-xl font-extrabold text-white truncate block">{leader[0]}</span>
              <span className="text-xs text-rose-300 font-bold tabular-nums">
                {leader[1]} votes ({Math.round((leader[1] / totalVotes) * 100)}%)
              </span>
            </div>
          </div>
        )}

        {hasPlayers && (
          <span className="text-xs sm:text-sm text-zinc-300 font-semibold tabular-nums">
            {totalVotes > 0 ? `${totalVotes} votes cast` : 'Pass or tap players to cast the group ballot.'}
          </span>
        )}

        <div className="w-full max-w-md mt-4">
          <CardRatingBar prompt={activePrompt} />
        </div>
      </div>

      {hasPlayers && (
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-4xl">
          {players.map((player) => {
            const count = votes[player] || 0;
            const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            return (
              <div key={player} className="relative rounded-2xl glass-panel border border-white/15 p-3 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleCastVote(player)}
                  className="w-full flex flex-col items-center gap-1 active:scale-95 transition-transform"
                >
                  <span className="text-sm font-bold text-white truncate max-w-full">{player}</span>
                  <span className="text-xs font-bold text-rose-300 tabular-nums">
                    {secretMode && !isRevealed ? 'Tap to vote' : `${count} ${count === 1 ? 'vote' : 'votes'}${totalVotes > 0 ? ` (${pct}%)` : ''}`}
                  </span>
                </button>
                {count > 0 && !secretMode && (
                  <button
                    type="button"
                    onClick={() => handleUndoVote(player)}
                    aria-label={`Undo one vote for ${player}`}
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

      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        {hasPlayers && totalVotes > 0 && !isRevealed && (
          <button
            type="button"
            onClick={handleReveal}
            className="px-8 py-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm sm:text-base shadow-neon-rose active:scale-95 transition-all"
          >
            Reveal Winner
          </button>
        )}

        {hasPlayers && totalVotes > 0 && (
          <button
            type="button"
            onClick={() => {
              setVotes({});
              setIsRevealed(false);
            }}
            className="px-5 py-4 rounded-2xl border border-white/15 bg-zinc-900 text-zinc-200 font-bold text-sm flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleNext}
          className="px-8 py-4 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-sm sm:text-base shadow-neon-pink flex items-center gap-2 active:scale-95 transition-all"
        >
          <span>Next Card</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
