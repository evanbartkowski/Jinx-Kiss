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
import { EyeOff, Send, ArrowRight, SkipForward, Lock } from 'lucide-react';

interface ConfessionsGameProps {
  prompts: PromptItem[];
  players?: string[];
}

interface SubmittedConfession {
  id: string;
  text: string;
  authorName?: string;
  guesses: Record<string, string>;
}

export const ConfessionsGame: React.FC<ConfessionsGameProps> = ({ prompts, players }) => {
  const activePlayers = players && players.length >= 2 ? players : [];
  const hasPlayers = activePlayers.length >= 2;
  const rollForLegendaryCard = useLegendaryDraw();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [activePrompt, setActivePrompt] = useLivePromptState<PromptItem>(() => {
    const first = prompts[0] || { id: 'cf-default', gameId: 'confessions', category: 'medium', text: 'Share a secret nobody in this game knows about you.' };
    return rollForLegendaryCard(first, first.category, 'confessions', 0.02, first.playMode);
  });
  const [anonymousSubmissions, setAnonymousSubmissions] = useState<SubmittedConfession[]>([]);
  const [inputConfession, setInputConfession] = useState('');
  const [selectedAuthor, setSelectedAuthor] = useState('');
  const [passCurtain, setPassCurtain] = useState(false);
  const [activeRevealedIdx, setActiveRevealedIdx] = useState(0);
  const [isAuthorRevealed, setIsAuthorRevealed] = useState(false);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [mode, setMode] = useState<'submit' | 'play'>('submit');

  const isLegendary = isPromptLegendary(activePrompt);

  useEffect(() => {
    if (activePrompt && isLegendary) triggerLegendaryCardEffects(activePrompt);
  }, [activePrompt?.id, isLegendary]);

  const handleAddSubmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputConfession.trim()) return;
    soundEffects.playClick();
    setAnonymousSubmissions((prev) => [
      ...prev,
      {
        id: `conf-${Date.now()}-${prev.length}`,
        text: inputConfession.trim(),
        authorName: selectedAuthor || 'Anonymous',
        guesses: {},
      },
    ]);
    setInputConfession('');
    setSelectedAuthor('');
    // Show privacy curtain so the next person taking the phone cannot peek
    setPassCurtain(true);
  };

  const handleStartReview = () => {
    soundEffects.playMystery();
    setMode('play');
    setActiveRevealedIdx(0);
    setIsAuthorRevealed(false);
    setSelectedGuess(null);
    setPassCurtain(false);
  };

  const handleSelectGuess = (guessedPlayer: string) => {
    if (isAuthorRevealed) return;
    soundEffects.playClick();
    setSelectedGuess(guessedPlayer);
  };

  const handleRevealAuthor = () => {
    soundEffects.playSuccess();
    setIsAuthorRevealed(true);
    if (selectedGuess && selectedGuess === activeConfession?.authorName) {
      fireConfetti({ particleCount: 35, spread: 60, origin: { y: 0.6 }, colors: ['#8B5CF6', '#C084FC', '#10B981'] });
    }
  };

  const skipTopic = () => {
    soundEffects.playCardFlip();
    const nextIdx = (currentIndex + 1) % prompts.length;
    const nextP = prompts[nextIdx] || prompts[0];
    sessionService.markCardSeen(`${nextP.playMode || 'in-person'}_confessions_${nextP.category}`, nextP.id);
    setActivePrompt(rollForLegendaryCard(nextP, nextP.category, 'confessions', 0.02, nextP?.playMode));
    setCurrentIndex(nextIdx);
    setMode('submit');
    setAnonymousSubmissions([]);
    setPassCurtain(false);
    setIsAuthorRevealed(false);
    setSelectedGuess(null);
  };

  const handleNextConfession = () => {
    soundEffects.playClick();
    setIsAuthorRevealed(false);
    setSelectedGuess(null);
    if (activeRevealedIdx + 1 < anonymousSubmissions.length) {
      setActiveRevealedIdx((prev) => prev + 1);
    } else {
      skipTopic();
    }
  };

  const activeConfession = anonymousSubmissions[activeRevealedIdx];
  if (!activePrompt) return <RemovedPrompt onNext={skipTopic} />;

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-950/60 border border-purple-500/50 text-purple-200 flex items-center gap-2 tabular-nums">
        <EyeOff className="w-3.5 h-3.5" />
        <span>Confessions · Topic {currentIndex + 1}/{prompts.length}</span>
      </span>

      <div
        key={activePrompt.id}
        className={`w-full min-h-[340px] sm:min-h-[440px] p-6 sm:p-12 md:p-16 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-deal ${
          isLegendary ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30' : 'border-purple-500/45'
        }`}
      >
        {isLegendary && (
          <div className="mb-3">
            <LegendaryCardBadge title={activePrompt.legendaryTitle} />
          </div>
        )}

        <p className="text-2xl sm:text-4xl font-extrabold text-white leading-snug mb-6 max-w-4xl">
          "{activePrompt.text}"
        </p>

        {mode === 'submit' ? (
          passCurtain ? (
            <div className="w-full max-w-lg py-10 px-6 rounded-2xl bg-black/70 border border-purple-500/40 flex flex-col items-center gap-4 animate-scale-in">
              <Lock className="w-8 h-8 text-purple-300" />
              <p className="text-base font-bold text-white">Secret locked in the vault.</p>
              <p className="text-xs text-zinc-300">Pass the device to the next player before tapping continue.</p>
              <div className="flex flex-wrap gap-2.5 justify-center mt-2">
                <button
                  type="button"
                  onClick={() => setPassCurtain(false)}
                  className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold"
                >
                  Next Player Submit
                </button>
                <button
                  type="button"
                  onClick={handleStartReview}
                  className="px-5 py-2.5 rounded-xl bg-brand-pink hover:bg-pink-500 text-white text-xs font-bold shadow-neon-pink"
                >
                  Reveal All ({anonymousSubmissions.length})
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-col items-center">
              <form onSubmit={handleAddSubmission} className="w-full max-w-xl flex flex-col gap-3">
                <textarea
                  aria-label="Your anonymous confession"
                  value={inputConfession}
                  onChange={(e) => setInputConfession(e.target.value)}
                  placeholder={activePrompt.confessionStarter || 'Type your confession here…'}
                  rows={3}
                  className="w-full rounded-2xl bg-black/60 border border-white/15 p-4 text-sm sm:text-base text-white placeholder-zinc-400 resize-none"
                />

                <div className="flex flex-col sm:flex-row gap-2.5">
                  {hasPlayers && (
                    <select
                      aria-label="Select who wrote this secret (hidden until reveal)"
                      value={selectedAuthor}
                      onChange={(e) => setSelectedAuthor(e.target.value)}
                      className="w-full sm:flex-1 bg-black/60 border border-white/15 rounded-xl px-4 py-3 text-xs sm:text-sm text-zinc-200"
                    >
                      <option value="">(Keep fully anonymous)</option>
                      {activePlayers.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  )}

                  <button
                    type="submit"
                    disabled={!inputConfession.trim()}
                    className={`w-full sm:flex-1 px-6 py-3 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all ${
                      inputConfession.trim()
                        ? 'bg-brand-violet hover:bg-purple-500 text-white shadow-neon-violet active:scale-95'
                        : 'bg-zinc-800 text-zinc-400 cursor-not-allowed'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    <span>Lock Secret</span>
                  </button>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 w-full max-w-xl pt-4 border-t border-white/[0.08]">
                <span className="text-xs font-semibold text-purple-200 tabular-nums">
                  {anonymousSubmissions.length} {anonymousSubmissions.length === 1 ? 'secret' : 'secrets'} in vault
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={skipTopic}
                    className="px-4 py-2 rounded-xl border border-white/15 text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-1.5"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Skip Topic</span>
                  </button>
                  {anonymousSubmissions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleStartReview}
                      className="px-5 py-2 rounded-xl bg-brand-pink hover:bg-pink-500 text-white font-bold text-xs shadow-neon-pink"
                    >
                      Read Secrets
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="w-full flex flex-col items-center animate-fade-in">
            <span className="text-xs uppercase tracking-wider text-purple-300 font-bold mb-2 tabular-nums">
              Secret {activeRevealedIdx + 1} of {anonymousSubmissions.length}
            </span>

            <div className="w-full max-w-2xl p-6 rounded-2xl bg-black/70 border border-purple-500/40 my-3">
              <p className="text-xl sm:text-3xl font-bold text-zinc-100 italic">"{activeConfession?.text}"</p>
            </div>

            {hasPlayers && (
              <div className="w-full max-w-xl my-4">
                <span className="text-xs font-bold uppercase text-zinc-300 block mb-2">
                  Who wrote it?
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {activePlayers.map((player) => {
                    const isPicked = selectedGuess === player;
                    return (
                      <button
                        type="button"
                        key={player}
                        onClick={() => handleSelectGuess(player)}
                        disabled={isAuthorRevealed}
                        className={`p-3 rounded-xl border text-xs sm:text-sm font-bold transition-all ${
                          isPicked
                            ? 'border-brand-pink bg-brand-pink/25 text-white'
                            : 'glass-panel border-white/15 hover:border-purple-400/60 text-zinc-100'
                        }`}
                      >
                        <span className="truncate block">{player}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {hasPlayers && (
              isAuthorRevealed ? (
                <div className="animate-scale-in p-4 rounded-2xl bg-purple-950/80 border border-purple-400/60 my-2 text-center w-full max-w-md">
                  <span className="text-xs uppercase tracking-wider text-purple-200 font-bold block mb-1">Confessed By</span>
                  <span className="text-2xl font-extrabold text-white">{activeConfession?.authorName}</span>
                  {selectedGuess && (
                    <span className="text-xs block mt-1 text-zinc-200">
                      {selectedGuess === activeConfession?.authorName ? 'Nailed it!' : `Guessed ${selectedGuess}`}
                    </span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleRevealAuthor}
                  className="mt-2 px-6 py-2.5 rounded-xl border border-purple-400/50 bg-purple-900/40 text-purple-100 hover:bg-purple-900/60 text-xs font-bold"
                >
                  Unmask Author
                </button>
              )
            )}

            <button
              type="button"
              onClick={handleNextConfession}
              className="mt-5 px-8 py-3.5 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-bold text-sm shadow-neon-pink flex items-center gap-2"
            >
              <span>{activeRevealedIdx + 1 < anonymousSubmissions.length ? 'Next Secret' : 'Next Topic'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="w-full max-w-md mt-6">
          <CardRatingBar prompt={activePrompt} />
        </div>
      </div>
    </div>
  );
};
