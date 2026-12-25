import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect } from 'react';
import { PromptItem } from '../../types/game';
import { votingService, VoteStats } from '../../services/votingService';
import { sessionService } from '../../services/sessionService';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { ArrowRight, ThumbsUp, ThumbsDown, MessageSquare, SkipForward } from 'lucide-react';

interface HotTakesGameProps {
  prompts: PromptItem[];
  players: string[];
}

export const HotTakesGame: React.FC<HotTakesGameProps> = ({ prompts, players }) => {
  const rollForLegendaryCard = useLegendaryDraw();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [vote, setVote] = useState<'agree' | 'disagree' | null>(null);
  const [stats, setStats] = useState<VoteStats | null>(null);
  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const initial = prompts[0] || {
      id: 'init-ht',
      gameId: 'hot-takes',
      category: 'medium',
      text: 'Hot take…',
    };
    return rollForLegendaryCard(initial, initial.category || 'medium', 'hot-takes', 0.02, initial.playMode);
  });

  const isLegendary = isPromptLegendary(activePrompt);
  const activePlayer = players.length > 0 ? players[playerIndex % players.length] : null;

  useEffect(() => {
    if (isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  const handleVote = async (choice: 'agree' | 'disagree') => {
    if (!activePrompt || vote) return;
    setVote(choice);
    soundEffects.playVoteSubmit();
    try {
      const result = await votingService.recordVote(activePrompt.id, choice === 'agree' ? 'A' : 'B', activePlayer || undefined);
      setStats(result);
      soundEffects.playVoteReveal();
    } catch {
      setStats(votingService.getStats(activePrompt.id));
    }
  };

  const nextCard = () => {
    soundEffects.playCardFlip();
    setVote(null);
    setStats(null);
    if (players.length > 0) setPlayerIndex((prev) => (prev + 1) % players.length);
    const nextIdx = (currentIndex + 1) % prompts.length;
    setCurrentIndex(nextIdx);
    const nextP = prompts[nextIdx] || prompts[0];
    sessionService.markCardSeen(`${nextP.playMode || 'in-person'}_hot-takes_${nextP.category}`, nextP.id);
    setActivePrompt(rollForLegendaryCard(nextP, nextP.category || 'medium', 'hot-takes', 0.02, nextP?.playMode));
  };

  if (!activePrompt) return <RemovedPrompt onNext={nextCard} />;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      <div className="flex items-center gap-3 flex-wrap justify-center">
        {isLegendary ? (
          <LegendaryCardBadge title={activePrompt.legendaryTitle || 'LEGENDARY HOT TAKE'} size="lg" />
        ) : (
          <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-orange-950/60 border border-orange-500/50 text-orange-200 tabular-nums">
            Hot Take {currentIndex + 1} / {prompts.length}
          </span>
        )}
        {activePlayer && (
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-zinc-900 border border-white/15 text-white">
            Defending: {activePlayer}
          </span>
        )}
      </div>

      <div
        key={activePrompt.id}
        className={`w-full min-h-[320px] sm:min-h-[420px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30' : 'border-orange-500/45'
        }`}
      >
        <p className={`text-2xl sm:text-4xl md:text-5xl font-extrabold leading-snug my-6 max-w-4xl ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
          "{activePrompt.text}"
        </p>

        {vote && activePrompt.discussionPrompt && (
          <div className="w-full max-w-2xl p-4 rounded-2xl bg-orange-950/50 border border-orange-500/40 flex items-start gap-3 text-left animate-fade-in my-3">
            <MessageSquare className="w-5 h-5 text-orange-300 shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-bold text-orange-200 uppercase tracking-wider block">Follow-Up Debate</span>
              <p className="text-sm text-zinc-100 mt-0.5">{activePrompt.discussionPrompt}</p>
            </div>
          </div>
        )}

        {stats && (
          <div className="w-full max-w-sm mt-2 flex items-center justify-around gap-6 animate-fade-in tabular-nums">
            <div className="text-center">
              <span className="text-xs font-semibold text-zinc-300">Agree</span>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400">{stats.optionAPercentage}%</div>
            </div>
            <div className="text-center">
              <span className="text-xs font-semibold text-zinc-300">Disagree</span>
              <div className="text-2xl sm:text-3xl font-extrabold text-red-400">{stats.optionBPercentage}%</div>
            </div>
          </div>
        )}

        <div className="w-full max-w-md mt-4">
          <CardRatingBar prompt={activePrompt} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        <button
          type="button"
          onClick={() => handleVote('agree')}
          disabled={!!vote}
          className={`flex-1 min-w-[130px] max-w-[230px] py-4 rounded-2xl border font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            vote === 'agree'
              ? 'bg-emerald-600 border-emerald-400 text-white shadow-neon-green'
              : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/60 disabled:opacity-50'
          }`}
        >
          <ThumbsUp className="w-5 h-5" />
          <span>Agree</span>
        </button>

        <button
          type="button"
          onClick={() => handleVote('disagree')}
          disabled={!!vote}
          className={`flex-1 min-w-[130px] max-w-[230px] py-4 rounded-2xl border font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
            vote === 'disagree'
              ? 'bg-red-600 border-red-400 text-white shadow-neon-red'
              : 'bg-red-950/40 border-red-500/40 text-red-200 hover:bg-red-900/60 disabled:opacity-50'
          }`}
        >
          <ThumbsDown className="w-5 h-5" />
          <span>Disagree</span>
        </button>

        <button
          type="button"
          onClick={nextCard}
          className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-sm sm:text-base shadow-neon-amber flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
        >
          {vote ? <span>Next Take</span> : <><SkipForward className="w-4 h-4" /><span>Skip</span></>}
          {vote && <ArrowRight className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};
