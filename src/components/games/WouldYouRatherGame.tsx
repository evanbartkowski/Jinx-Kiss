import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { RemovedPrompt } from '../common/RemovedPrompt';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect } from 'react';
import { PromptItem } from '../../types/game';
import { votingService, VoteStats, SavedPlayerInfo } from '../../services/votingService';
import { sessionService } from '../../services/sessionService';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { Modal } from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowRight,
  CheckCircle2,
  Users,
  Trophy,
  Flame,
  Edit2,
  Check,
  X,
  History,
  Scale,
  SkipForward,
} from 'lucide-react';

interface WouldYouRatherGameProps {
  prompts: PromptItem[];
  players: string[];
}

const CUSTOM_NAME_KEY = 'jinxkiss_wyr_custom_player_name';

export const WouldYouRatherGame: React.FC<WouldYouRatherGameProps> = ({ prompts, players }) => {
  const { currentUser } = useAuth();
  const authUser = currentUser?.username || null;

  const rollForLegendaryCard = useLegendaryDraw();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<'A' | 'B' | null>(null);
  const [voteStats, setVoteStats] = useState<VoteStats | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [partyVotes, setPartyVotes] = useState<Record<string, 'A' | 'B'>>({});
  const [showRosterModal, setShowRosterModal] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);

  const [customName, setCustomName] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_NAME_KEY);
      if (saved) return saved;
    } catch {
      // Fallback
    }
    return authUser || 'You';
  });
  const [tempNameInput, setTempNameInput] = useState(customName);

  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const initial = prompts[0] || {
      id: 'init',
      gameId: 'would-you-rather',
      category: 'medium',
      text: 'Would you rather?',
    };
    return rollForLegendaryCard(initial, initial.category || 'medium', 'would-you-rather', 0.02, initial.playMode);
  });

  const isLegendary = isPromptLegendary(activePrompt);
  const activePlayerName = players.length > 0 ? players[playerIndex % players.length] : customName;

  useEffect(() => {
    if (isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  useEffect(() => {
    if (!activePrompt) return;
    let isMounted = true;
    votingService.fetchStats(activePrompt.id).then((freshStats) => {
      if (isMounted && selectedChoice) setVoteStats(freshStats);
    });
    return () => {
      isMounted = false;
    };
  }, [activePrompt?.id]);

  const handleSaveCustomName = () => {
    const trimmed = tempNameInput.trim() || 'You';
    setCustomName(trimmed);
    setIsEditingName(false);
    try {
      localStorage.setItem(CUSTOM_NAME_KEY, trimmed);
    } catch {
      // Ignore
    }
  };

  const handleVote = async (choice: 'A' | 'B') => {
    if (!activePrompt || selectedChoice || isSubmitting) return;
    setSelectedChoice(choice);
    setIsSubmitting(true);
    soundEffects.playVoteSubmit();

    if (players.length > 0) {
      setPartyVotes((prev) => ({ ...prev, [activePlayerName]: choice }));
    }

    try {
      const stats = await votingService.recordVote(activePrompt.id, choice, activePlayerName);
      setVoteStats(stats);
      soundEffects.playVoteReveal();
      if (stats.totalVotes >= 2 && stats.optionAPercentage === 50) {
        fireConfetti({ particleCount: 35, spread: 60, origin: { y: 0.6 }, colors: ['#06B6D4', '#FF4DA6'] });
      }
    } catch {
      setVoteStats(votingService.getStats(activePrompt.id));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePartyPlayerVote = async (playerName: string, choice: 'A' | 'B') => {
    if (!activePrompt || partyVotes[playerName]) return;
    soundEffects.playVoteSubmit();
    setPartyVotes((prev) => ({ ...prev, [playerName]: choice }));
    try {
      const updatedStats = await votingService.recordVote(activePrompt.id, choice, playerName);
      setVoteStats(updatedStats);
    } catch {
      setVoteStats(votingService.getStats(activePrompt.id));
    }
  };

  const nextCard = () => {
    soundEffects.playCardFlip();
    setSelectedChoice(null);
    setVoteStats(null);
    setPartyVotes({});
    if (players.length > 0) setPlayerIndex((prev) => (prev + 1) % players.length);
    const nextIdx = (currentIndex + 1) % prompts.length;
    setCurrentIndex(nextIdx);
    const nextP = prompts[nextIdx] || prompts[0];
    sessionService.markCardSeen(`${nextP.playMode || 'in-person'}_would-you-rather_${nextP.category}`, nextP.id);
    setActivePrompt(rollForLegendaryCard(nextP, nextP.category || 'medium', 'would-you-rather', 0.02, nextP?.playMode));
  };

  const votersA = voteStats?.recentVoters?.filter((v) => v.choice === 'A') || [];
  const votersB = voteStats?.recentVoters?.filter((v) => v.choice === 'B') || [];
  const allSavedPlayers: SavedPlayerInfo[] = votingService.getAllPlayers();

  if (!activePrompt) return <RemovedPrompt onNext={nextCard} />;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-5">
      {/* Turn / Roster Strip */}
      <div className="w-full flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          {players.length > 0 ? (
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-950/60 border border-cyan-500/45 text-cyan-200 text-xs sm:text-sm font-bold">
              <span>Turn:</span>
              <span className="text-white uppercase tracking-wide">{activePlayerName}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900/90 border border-white/15 text-zinc-200 text-xs font-semibold">
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span>Playing as:</span>
              {isEditingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label="Your player name"
                    value={tempNameInput}
                    onChange={(e) => setTempNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveCustomName()}
                    autoFocus
                    maxLength={20}
                    className="bg-black/80 border border-cyan-400 rounded px-2 py-0.5 text-xs text-white w-28 font-bold"
                  />
                  <button type="button" onClick={handleSaveCustomName} aria-label="Save name" className="p-1 rounded bg-cyan-600 text-white">
                    <Check className="w-3 h-3" />
                  </button>
                  <button type="button" onClick={() => setIsEditingName(false)} aria-label="Cancel" className="p-1 rounded bg-zinc-700 text-zinc-200">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-white font-bold">{customName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTempNameInput(customName);
                      setIsEditingName(true);
                    }}
                    aria-label="Change your player name"
                    className="text-zinc-300 hover:text-cyan-300 p-0.5"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowRosterModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-zinc-200 text-xs font-semibold cursor-pointer"
        >
          <History className="w-3.5 h-3.5 text-purple-300" />
          <span>Roster</span>
          {allSavedPlayers.length > 0 && (
            <span className="px-1.5 bg-purple-950 text-purple-200 rounded-full text-[11px] font-bold border border-purple-500/40 tabular-nums">
              {allSavedPlayers.length}
            </span>
          )}
        </button>
      </div>

      {/* Header Pill */}
      <div className="text-center flex flex-col items-center gap-1.5">
        {isLegendary ? (
          <LegendaryCardBadge title={activePrompt.legendaryTitle || 'LEGENDARY SHOWDOWN'} size="lg" />
        ) : (
          <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-cyan-950/60 border border-cyan-500/50 text-cyan-200">
            Would You Rather
          </span>
        )}
      </div>

      {/* Option A vs Option B */}
      <div key={activePrompt.id} className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 card-deal">
        {/* Option A */}
        <button
          type="button"
          onClick={() => handleVote('A')}
          disabled={!!selectedChoice}
          className={`p-6 sm:p-10 min-h-[200px] sm:min-h-[320px] rounded-3xl glass-panel border flex flex-col justify-between items-center text-center transition-all duration-200 active:scale-[0.98] ${
            selectedChoice ? 'cursor-default' : 'cursor-pointer hover:-translate-y-0.5'
          } ${
            selectedChoice === 'A'
              ? 'border-cyan-400 bg-cyan-950/45 ring-2 ring-cyan-400/50'
              : isLegendary
              ? 'border-2 border-yellow-400/80 bg-yellow-950/20'
              : 'border-cyan-500/35 hover:border-cyan-400/70'
          }`}
        >
          <div className="w-full flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border text-cyan-200 bg-cyan-950 border-cyan-500/45">
              Option A
            </span>
            {selectedChoice === 'A' && (
              <span className="flex items-center gap-1 text-xs font-bold text-cyan-200">
                <CheckCircle2 className="w-4 h-4" /> Your Pick
              </span>
            )}
          </div>

          <p className={`text-xl sm:text-3xl font-extrabold leading-snug my-4 flex-1 flex items-center justify-center ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
            {activePrompt.optionA || activePrompt.text}
          </p>

          {voteStats && (
            <div className="w-full mt-3 space-y-2 animate-fade-in">
              <div className="flex justify-between items-baseline text-xs font-bold text-cyan-200 tabular-nums">
                <span>{voteStats.optionACount} {voteStats.optionACount === 1 ? 'vote' : 'votes'}</span>
                <span className="text-2xl sm:text-3xl font-extrabold">{voteStats.optionAPercentage}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-black/70 overflow-hidden border border-white/10">
                <div className="h-full rounded-full bg-cyan-500 transition-all duration-700" style={{ width: `${voteStats.optionAPercentage}%` }} />
              </div>
              {votersA.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-2">
                  {votersA.slice(0, 5).map((v, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-950 border border-cyan-500/35 text-cyan-200">
                      {v.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </button>

        {/* Option B */}
        <button
          type="button"
          onClick={() => handleVote('B')}
          disabled={!!selectedChoice}
          className={`p-6 sm:p-10 min-h-[200px] sm:min-h-[320px] rounded-3xl glass-panel border flex flex-col justify-between items-center text-center transition-all duration-200 active:scale-[0.98] ${
            selectedChoice ? 'cursor-default' : 'cursor-pointer hover:-translate-y-0.5'
          } ${
            selectedChoice === 'B'
              ? 'border-pink-400 bg-pink-950/45 ring-2 ring-pink-400/50'
              : isLegendary
              ? 'border-2 border-yellow-400/80 bg-yellow-950/20'
              : 'border-pink-500/35 hover:border-pink-400/70'
          }`}
        >
          <div className="w-full flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border text-pink-200 bg-pink-950 border-pink-500/45">
              Option B
            </span>
            {selectedChoice === 'B' && (
              <span className="flex items-center gap-1 text-xs font-bold text-pink-200">
                <CheckCircle2 className="w-4 h-4" /> Your Pick
              </span>
            )}
          </div>

          <p className={`text-xl sm:text-3xl font-extrabold leading-snug my-4 flex-1 flex items-center justify-center ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
            {activePrompt.optionB || 'Face the opposite consequence'}
          </p>

          {voteStats && (
            <div className="w-full mt-3 space-y-2 animate-fade-in">
              <div className="flex justify-between items-baseline text-xs font-bold text-pink-200 tabular-nums">
                <span>{voteStats.optionBCount} {voteStats.optionBCount === 1 ? 'vote' : 'votes'}</span>
                <span className="text-2xl sm:text-3xl font-extrabold">{voteStats.optionBPercentage}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-black/70 overflow-hidden border border-white/10">
                <div className="h-full rounded-full bg-pink-500 transition-all duration-700" style={{ width: `${voteStats.optionBPercentage}%` }} />
              </div>
              {votersB.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-2">
                  {votersB.slice(0, 5).map((v, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-pink-950 border border-pink-500/35 text-pink-200">
                      {v.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </button>
      </div>

      {/* Honest Community Result Verdict */}
      {voteStats && selectedChoice && (
        <div className="w-full max-w-3xl p-4 rounded-2xl glass-panel border border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left animate-fade-in">
          <div className="flex items-center gap-3">
            {voteStats.totalVotes <= 1 ? (
              <Scale className="w-5 h-5 text-cyan-300 shrink-0" />
            ) : (selectedChoice === 'A' && voteStats.optionAPercentage > 50) || (selectedChoice === 'B' && voteStats.optionBPercentage > 50) ? (
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            ) : (
              <Flame className="w-5 h-5 text-orange-400 shrink-0" />
            )}
            <p className="text-sm font-bold text-white">
              {voteStats.totalVotes <= 1
                ? 'You cast the first real vote on this dilemma!'
                : voteStats.optionAPercentage === 50
                ? 'Dead 50/50 split!'
                : (selectedChoice === 'A' && voteStats.optionAPercentage > 50) || (selectedChoice === 'B' && voteStats.optionBPercentage > 50)
                ? `Majority pick (${selectedChoice === 'A' ? voteStats.optionAPercentage : voteStats.optionBPercentage}% agree).`
                : `Bold pick — only ${selectedChoice === 'A' ? voteStats.optionAPercentage : voteStats.optionBPercentage}% chose Option ${selectedChoice}.`}
            </p>
          </div>
          <span className="text-xs text-zinc-300 font-semibold tabular-nums">
            {voteStats.totalVotes} real {voteStats.totalVotes === 1 ? 'vote' : 'votes'} · {voteStats.isSynced ? 'Synced' : 'Local'}
          </span>
        </div>
      )}

      {/* Party Voting Breakdown */}
      {selectedChoice && players.length > 1 && (
        <div className="w-full max-w-3xl p-4 rounded-2xl bg-zinc-950/90 border border-white/10 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-purple-200 flex items-center gap-1.5">
              <Users className="w-4 h-4" /> Party Votes
            </span>
            <span className="text-zinc-300">Tap A or B for each player</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {players.map((p) => {
              const pick = partyVotes[p];
              return (
                <div key={p} className="flex items-center gap-2 bg-zinc-900 px-3 py-1.5 rounded-xl border border-white/10">
                  <span className="text-xs font-bold text-white">{p}:</span>
                  {pick ? (
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${pick === 'A' ? 'bg-cyan-950 text-cyan-200' : 'bg-pink-950 text-pink-200'}`}>
                      {pick}
                    </span>
                  ) : (
                    <div className="flex gap-1">
                      <button type="button" onClick={() => handlePartyPlayerVote(p, 'A')} className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-200 text-xs font-bold border border-cyan-500/40">A</button>
                      <button type="button" onClick={() => handlePartyPlayerVote(p, 'B')} className="px-2 py-0.5 rounded bg-pink-950 text-pink-200 text-xs font-bold border border-pink-500/40">B</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Next / Skip */}
      <div className="flex items-center gap-3">
        {!selectedChoice ? (
          <button
            type="button"
            onClick={nextCard}
            className="px-6 py-3 rounded-2xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-semibold text-sm flex items-center gap-2"
          >
            <SkipForward className="w-4 h-4" />
            <span>Skip Dilemma</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={nextCard}
            className="px-10 py-4 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-base shadow-neon-cyan flex items-center gap-2.5 active:scale-95 transition-all"
          >
            <span>Next Dilemma</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="w-full max-w-md">
        <CardRatingBar prompt={activePrompt} />
      </div>

      <Modal
        isOpen={showRosterModal}
        onClose={() => setShowRosterModal(false)}
        title="Would You Rather Roster"
        description="Real players who voted on this device."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
          {allSavedPlayers.length === 0 ? (
            <div className="text-center py-8 text-zinc-300 text-sm">
              No saved player votes yet.
            </div>
          ) : (
            allSavedPlayers.map((player, idx) => (
              <div key={`${player.name}-${idx}`} className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/70 border border-white/10 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-200 font-bold flex items-center justify-center tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-white text-sm">{player.name}</span>
                </div>
                <span className="text-cyan-200 font-bold tabular-nums">{player.totalVotes} votes</span>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
};
