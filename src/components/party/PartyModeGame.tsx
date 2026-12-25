import React, { useState, useEffect } from 'react';
import { GameId, GameCategory, PartyModeConfig, PromptItem, MysteryCard, SecretMission, Achievement } from '../../types/game';
import { GAMES_CONFIG } from '../../data/gamesConfig';
import { getPartyCategories, getPartyPromptPool, getPartyProgressionLadder } from '../../utils/partyPrompts';
import { useGameSettings } from '../../context/GameSettingsContext';
import { partyRequiresAdultConfirmation } from '../../utils/contentPolicy';
import { AgeConfirmationModal } from '../common/AgeConfirmationModal';
import { MYSTERY_CARDS } from '../../data/mysteryCards';
import { SECRET_MISSIONS } from '../../data/secretMissions';
import { SpecialCard } from '../../types/specialCard';
import { drawRandomSpecialCard, getSpecialCardChance } from '../../data/specialCards';
import { SpecialCardOverlay } from '../common/SpecialCardOverlay';
import {
  ProgressiveDifficultyState,
  advanceProgressiveRound,
} from '../../utils/progressiveDifficulty';
import { ProgressiveLevelUpModal } from '../common/ProgressiveLevelUpModal';
import { sessionService } from '../../services/sessionService';
import { ChaosWheel } from './ChaosWheel';
import { MysteryCardModal } from './MysteryCardModal';
import { PartyRecap } from './PartyRecap';
import { CardRatingBar } from '../common/CardRatingBar';
import { Modal } from '../common/Modal';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { achievementsService } from '../../services/achievementsService';
import { isPromptLegendary, rollForLegendaryCard, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { formatPromptText, getDynamicPromptFontClass } from '../../utils/promptTemplates';
import {
  Sparkles,
  Disc3,
  Clock,
  Trophy,
  ArrowRight,
  Pause,
  Play,
  SkipForward,
  Eye,
  Check,
  TrendingUp,
  ThumbsUp,
  ThumbsDown,
  Flag,
  HelpCircle,
  Flame,
  AlertTriangle,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useLivePromptState } from '../../hooks/useLivePrompt';

interface PartyModeGameProps {
  config: PartyModeConfig;
  onExit: () => void;
}

export const PartyModeGame: React.FC<PartyModeGameProps> = ({ config, onExit }) => {
  const { isAgeConfirmed, confirmAge } = useGameSettings();
  const awaitingAdultConfirmation = partyRequiresAdultConfirmation(config) && !isAgeConfirmed;

  const players = config.playerNames;
  const playMode = config.playMode || 'in-person';

  const makeInitialProgressiveState = (): ProgressiveDifficultyState => ({
    enabled: !!config.enableProgressiveDifficulty,
    currentCategory: getPartyCategories(config)[0],
    initialCategory: getPartyCategories(config)[0],
    roundsPerLevel: config.roundsPerProgressiveLevel || 5,
    roundsCompletedAtTier: 0,
    totalProgressiveRounds: 0,
    isPaused: false,
    hasJustLeveledUp: false,
  });

  const [currentRound, setCurrentRound] = useState(1);
  const [activeGameId, setActiveGameId] = useState<GameId>(config.selectedGames[0] || 'truth-or-dare');
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [currentPrompt, setCurrentPrompt] = useLivePromptState<PromptItem | null>(null);
  const [todChoice, setTodChoice] = useState<'truth' | 'dare' | 'double-dare' | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  const [progressiveState, setProgressiveState] = useState<ProgressiveDifficultyState>(makeInitialProgressiveState);
  const [showLevelUpModal, setShowLevelUpModal] = useState(false);
  const [levelUpInfo, setLevelUpInfo] = useState<{ newCat: GameCategory; prevCat: GameCategory } | null>(null);

  const [activeSpecialCard, setActiveSpecialCard] = useState<SpecialCard | null>(null);

  const [scores, setScores] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    config.playerNames.forEach((p) => { initial[p] = 0; });
    return initial;
  });

  const [timerLeft, setTimerLeft] = useState<number>(config.timerSeconds);
  const [isTimerPaused, setIsTimerPaused] = useState(false);

  const [multiplier, setMultiplier] = useState(1);
  const [showChaosWheel, setShowChaosWheel] = useState(false);
  const [activeMysteryCard, setActiveMysteryCard] = useState<MysteryCard | null>(null);
  const [assignedMissions, setAssignedMissions] = useState<Record<string, SecretMission>>({});
  const [completedMissions, setCompletedMissions] = useState<Set<string>>(new Set());
  const [isSecretMissionPeeking, setIsSecretMissionPeeking] = useState(false);
  const [showPartyRecap, setShowPartyRecap] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [unlockedAchievements, setUnlockedAchievements] = useState<Achievement[]>([]);

  const activePlayer = players.length > 0 ? players[activePlayerIndex % players.length] : null;

  const pickPromptForGame = (
    gameId: GameId,
    categoryOverride?: GameCategory,
    todTypeOverride?: 'truth' | 'dare'
  ): PromptItem | null => {
    const categories = getPartyCategories(config, categoryOverride || (progressiveState.enabled ? progressiveState.currentCategory : undefined));
    const cat = categories[Math.floor(Math.random() * categories.length)];
    let pool = getPartyPromptPool(gameId, config, cat);
    if (gameId === 'truth-or-dare' && todTypeOverride) {
      const typed = pool.filter((p) => p.type === todTypeOverride);
      if (typed.length > 0) pool = typed;
    }
    const historyKey = `${playMode}_${gameId}_${cat}${todTypeOverride ? `_${todTypeOverride}` : ''}`;
    const unseenPool = sessionService.filterUnseenCards(historyKey, pool);
    if (unseenPool.length > 0) {
      const chosen = unseenPool[Math.floor(Math.random() * unseenPool.length)];
      const rolled = rollForLegendaryCard(chosen, cat, gameId, 0.02, playMode);
      sessionService.markCardSeen(historyKey, rolled.id);
      return rolled;
    }
    return null;
  };

  const handleChooseTruthOrDare = (choice: 'truth' | 'dare' | 'double-dare') => {
    const targetType: 'truth' | 'dare' = choice === 'truth' ? 'truth' : 'dare';
    const picked = pickPromptForGame('truth-or-dare', undefined, targetType);
    setTodChoice(choice);
    setCurrentPrompt(picked);
    if (picked && isPromptLegendary(picked)) triggerLegendaryCardEffects(picked);
    else soundEffects.playCardFlip();
    setTimerLeft(config.timerSeconds);
  };

  const assignShuffledMissions = () => {
    const shuffled = [...SECRET_MISSIONS].sort(() => Math.random() - 0.5);
    const map: Record<string, SecretMission> = {};
    players.forEach((p, idx) => {
      map[p] = shuffled[idx % shuffled.length];
    });
    setAssignedMissions(map);
    setCompletedMissions(new Set());
  };

  useEffect(() => {
    if (currentPrompt && isPromptLegendary(currentPrompt)) {
      triggerLegendaryCardEffects(currentPrompt);
    }
  }, [currentPrompt?.id, currentPrompt?.isLegendary]);

  useEffect(() => {
    if (awaitingAdultConfirmation) return;
    setTodChoice(null);
    const initialPrompt = activeGameId === 'truth-or-dare' ? null : pickPromptForGame(activeGameId);
    setCurrentPrompt(initialPrompt);
    sessionService.saveActiveSession({
      mode: 'party',
      playMode,
      gameId: activeGameId,
      category: progressiveState.currentCategory,
      players,
      currentRound: 1,
      scores,
      partyConfig: config,
    });
    assignShuffledMissions();
  }, [awaitingAdultConfirmation]);

  useEffect(() => {
    if (awaitingAdultConfirmation || config.timerSeconds === 0 || isTimerPaused || showChaosWheel || activeMysteryCard || showPartyRecap || showEndConfirm) return;
    if (timerLeft <= 0) return;

    const interval = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          soundEffects.playBuzzer();
          return 0;
        }
        if (prev <= 5) soundEffects.playTick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerLeft, isTimerPaused, showChaosWheel, activeMysteryCard, showPartyRecap, showEndConfirm, config.timerSeconds, awaitingAdultConfirmation]);

  const handleCompleteSecretMission = () => {
    if (!activePlayer) return;
    const mission = assignedMissions[activePlayer];
    if (!mission || completedMissions.has(activePlayer)) return;
    setCompletedMissions((prev) => new Set(prev).add(activePlayer));
    setScores((prev) => ({
      ...prev,
      [activePlayer]: (prev[activePlayer] || 0) + mission.rewardPoints,
    }));
    soundEffects.playSuccess();
    fireConfetti({ particleCount: 40, spread: 65, origin: { y: 0.6 }, colors: ['#14B8A6', '#10B981', '#FACC15'] });
    const ach = achievementsService.unlock('undercover-agent');
    if (ach) setUnlockedAchievements((prev) => [...prev, ach]);
    setIsSecretMissionPeeking(false);
  };

  const getRoundPoints = (kind: 'done' | 'chicken' | 'pass') => {
    if (kind === 'pass') return 0;
    if (kind === 'chicken') return -5 * multiplier;
    if (activeGameId === 'truth-or-dare') {
      if (todChoice === 'double-dare') return 25 * multiplier;
      if (todChoice === 'dare') return 15 * multiplier;
      return 10 * multiplier;
    }
    return 10 * multiplier;
  };

  const handleNextRound = (outcome: boolean | 'chicken' | 'pass' = false) => {
    soundEffects.playCardFlip();
    setSelectedChoice(null);

    let updatedScores = { ...scores };
    if (activePlayer) {
      const delta =
        outcome === true
          ? getRoundPoints('done')
          : outcome === 'chicken'
          ? getRoundPoints('chicken')
          : 0;
      if (delta !== 0) {
        updatedScores = { ...scores, [activePlayer]: (scores[activePlayer] || 0) + delta };
        setScores(updatedScores);
      }
      if (outcome === true) soundEffects.playSuccess();
      else if (outcome === 'chicken') soundEffects.playBuzzer();
    }

    if (currentRound >= 20) {
      const ach = achievementsService.unlock('party-animal');
      if (ach) setUnlockedAchievements((prev) => [...prev, ach]);
    }

    if (config.roundCount !== 'endless' && currentRound >= config.roundCount) {
      setShowPartyRecap(true);
      sessionService.clearActiveSession();
      return;
    }

    const nextRoundNumber = currentRound + 1;
    setCurrentRound(nextRoundNumber);

    // Safe turn rotation (never NaN when players.length === 0)
    if (players.length > 0) {
      setActivePlayerIndex((prev) => (prev + 1) % players.length);
    }

    let activeCat = progressiveState.currentCategory;
    if (progressiveState.enabled) {
      const { newState, didLevelUp, newCategory } = advanceProgressiveRound(progressiveState, getPartyProgressionLadder(config));
      setProgressiveState(newState);
      if (didLevelUp) {
        setLevelUpInfo({ newCat: newCategory, prevCat: activeCat });
        setShowLevelUpModal(true);
        activeCat = newCategory;
      }
    }

    const otherGames = config.selectedGames.filter((g) => g !== activeGameId);
    const nextGame = otherGames.length > 0 ? otherGames[Math.floor(Math.random() * otherGames.length)] : config.selectedGames[0];
    setActiveGameId(nextGame);
    setTodChoice(null);

    const nextPrompt = nextGame === 'truth-or-dare'
      ? null
      : pickPromptForGame(nextGame, progressiveState.enabled ? activeCat : undefined);
    setCurrentPrompt(nextPrompt);

    sessionService.saveActiveSession({
      mode: 'party',
      playMode,
      gameId: nextGame,
      category: nextPrompt?.category || activeCat,
      players,
      currentRound: nextRoundNumber,
      scores: updatedScores,
      partyConfig: config,
    });

    setMultiplier(1);
    setTimerLeft(config.timerSeconds);
    setIsSecretMissionPeeking(false);

    // Trigger Special Cards and Mystery Cards independently (Mystery Cards were previously dead code)
    const specialEnabled = config.enableSpecialCards !== false && config.specialCardFrequency !== 'off';
    const mysteryEnabled = !!config.enableMysteryCards;
    const roll = Math.random();
    const specialChance = specialEnabled ? getSpecialCardChance(config.specialCardFrequency || 'normal') : 0;
    const mysteryChance = mysteryEnabled ? 0.14 : 0;

    if (specialEnabled && roll < specialChance) {
      setActiveSpecialCard(drawRandomSpecialCard());
    } else if (mysteryEnabled && roll < specialChance + mysteryChance) {
      setActiveMysteryCard(MYSTERY_CARDS[Math.floor(Math.random() * MYSTERY_CARDS.length)]);
    }
  };

  const handleSkipPrompt = () => {
    soundEffects.playCardFlip();
    setSelectedChoice(null);
    setCurrentPrompt(pickPromptForGame(activeGameId, currentPrompt?.category));
    setTimerLeft(config.timerSeconds);
  };

  const handleChaosWheelTrigger = () => {
    soundEffects.playClick();
    setShowChaosWheel(true);
    const ach = achievementsService.unlock('chaos-magnet');
    if (ach) setUnlockedAchievements((prev) => [...prev, ach]);
  };

  const handleConfirmEndParty = () => {
    setShowEndConfirm(false);
    sessionService.clearActiveSession();
    setShowPartyRecap(true);
  };

  const handlePlayAgain = () => {
    setCurrentRound(1);
    setActivePlayerIndex(0);
    setSelectedChoice(null);
    setMultiplier(1);
    setTimerLeft(config.timerSeconds);
    setProgressiveState(makeInitialProgressiveState());
    setUnlockedAchievements([]);
    const fresh: Record<string, number> = {};
    players.forEach((p) => { fresh[p] = 0; });
    setScores(fresh);
    assignShuffledMissions();
    const startGame = config.selectedGames[0] || 'truth-or-dare';
    setActiveGameId(startGame);
    setCurrentPrompt(pickPromptForGame(startGame));
    setShowPartyRecap(false);
  };

  const originGameId = currentPrompt?.originGameId || activeGameId;
  const activeMetadata = GAMES_CONFIG[originGameId] || GAMES_CONFIG[activeGameId] || GAMES_CONFIG['truth-or-dare'];
  const activeMission = activePlayer && !completedMissions.has(activePlayer) ? assignedMissions[activePlayer] : undefined;
  const isLegendary = isPromptLegendary(currentPrompt);
  const topScore = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];

  if (awaitingAdultConfirmation) {
    return <AgeConfirmationModal isOpen onConfirm={confirmAge} onCancel={onExit} />;
  }

  if (showPartyRecap) {
    return (
      <PartyRecap
        totalRounds={currentRound}
        scores={scores}
        unlockedAchievements={unlockedAchievements}
        onPlayAgain={handlePlayAgain}
        onHome={onExit}
      />
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100dvh-5rem)] px-4 sm:px-6 lg:px-8 py-5 flex flex-col justify-between items-center gap-5 select-none">
      {/* Top Banner */}
      <div className="w-full flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08] flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 border border-white/15 text-white tabular-nums">
            Round {currentRound}{config.roundCount !== 'endless' ? ` / ${config.roundCount}` : ''}
          </span>
          {multiplier > 1 && (
            <span className="px-3 py-1.5 rounded-full text-xs font-bold uppercase bg-amber-500/20 border border-amber-500/45 text-amber-200">
              {multiplier}x Points
            </span>
          )}
          {progressiveState.enabled && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-rose-950/60 border border-rose-500/40 text-rose-200 tabular-nums">
              <TrendingUp className="w-3.5 h-3.5" />
              {progressiveState.currentCategory} ({progressiveState.roundsCompletedAtTier}/{progressiveState.roundsPerLevel})
            </span>
          )}
        </div>

        {config.enableScoring && topScore && (
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-white/15 text-xs text-zinc-200 tabular-nums">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-semibold truncate max-w-[140px]">{topScore[0]}:</span>
            <span className="font-extrabold text-white">{topScore[1]} pts</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowEndConfirm(true)}
          className="text-xs font-bold text-zinc-300 hover:text-white px-4 py-2 rounded-xl border border-white/15 hover:border-white/30 transition-all cursor-pointer"
        >
          End Party
        </button>
      </div>

      {/* Active Game & Player */}
      <div className="w-full flex flex-col items-center text-center">
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border mb-2"
          style={{
            borderColor: `${activeMetadata.themeColor}50`,
            backgroundColor: `${activeMetadata.themeColor}18`,
            color: activeMetadata.themeColor,
          }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{activeMetadata.title}</span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
          {activePlayer ? (
            <>
              <span style={{ color: activeMetadata.themeColor }}>{activePlayer}&apos;s</span> Turn
            </>
          ) : (
            <span style={{ color: activeMetadata.themeColor }}>Next Person&apos;s Turn</span>
          )}
        </h2>
      </div>

      {/* Timer Bar */}
      {config.timerSeconds > 0 && (
        <div className="w-full max-w-md flex flex-col items-center gap-1.5">
          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 ${timerLeft <= 5 ? 'bg-rose-500' : 'bg-brand-pink'}`}
              style={{ width: `${(timerLeft / config.timerSeconds) * 100}%` }}
            />
          </div>
          <div className="flex items-center justify-between w-full text-xs text-zinc-300 font-semibold tabular-nums">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {timerLeft}s
            </span>
            <button
              type="button"
              onClick={() => setIsTimerPaused(!isTimerPaused)}
              className="text-zinc-200 hover:text-white flex items-center gap-1"
            >
              {isTimerPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isTimerPaused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Card with Truth or Dare Choice + Game-Specific Interactive Controls */}
      {activeGameId === 'truth-or-dare' && !todChoice ? (
        <div className="w-full max-w-4xl p-6 sm:p-10 rounded-3xl glass-panel border border-brand-pink/45 flex flex-col items-center text-center gap-5 card-deal">
          <p className="text-xs font-bold uppercase tracking-wider text-pink-300">Truth or Dare — Make Your Choice</p>
          <h3 className="text-2xl sm:text-4xl font-extrabold text-white">
            {activePlayer ? `${activePlayer}, pick your fate:` : 'Pick your fate:'}
          </h3>
          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => handleChooseTruthOrDare('truth')}
              className="p-6 rounded-2xl border border-brand-pink/55 bg-brand-pink/15 hover:bg-brand-pink/25 text-white flex flex-col items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-7 h-7 text-brand-pink" />
              <span className="text-xl font-extrabold uppercase">Truth</span>
              <span className="text-xs font-bold text-pink-200 tabular-nums">+{10 * multiplier} pts</span>
            </button>
            <button
              type="button"
              onClick={() => handleChooseTruthOrDare('dare')}
              className="p-6 rounded-2xl border border-brand-violet/55 bg-brand-violet/15 hover:bg-brand-violet/25 text-white flex flex-col items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Flame className="w-7 h-7 text-purple-300" />
              <span className="text-xl font-extrabold uppercase">Dare</span>
              <span className="text-xs font-bold text-purple-200 tabular-nums">+{15 * multiplier} pts</span>
            </button>
            <button
              type="button"
              onClick={() => handleChooseTruthOrDare('double-dare')}
              className="p-6 rounded-2xl border border-amber-400/60 bg-amber-950/50 hover:bg-amber-900/60 text-white flex flex-col items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Zap className="w-7 h-7 text-amber-300" />
              <span className="text-xl font-extrabold uppercase">Double Dare</span>
              <span className="text-xs font-bold text-amber-200 tabular-nums">+{25 * multiplier} pts · 2× Bold</span>
            </button>
          </div>
        </div>
      ) : (() => {
        const displayPromptText = currentPrompt
          ? formatPromptText(currentPrompt.text, {
              players,
              activePlayer,
              playMode,
              seed: `${currentRound}-${currentPrompt.id}`,
            })
          : 'This card was removed. Skip to draw another.';
        const promptFontClass = getDynamicPromptFontClass(displayPromptText, 'hero');
        return (
      <div
        key={`${currentRound}-${currentPrompt?.id || 'none'}`}
        className={`w-full max-w-5xl min-h-[300px] sm:min-h-[400px] p-6 sm:p-12 rounded-3xl glass-panel border flex flex-col justify-between items-center text-center card-flip-in ${
          isLegendary ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30' : ''
        }`}
        style={isLegendary ? undefined : { borderColor: `${activeMetadata.themeColor}50` }}
      >
        <div className="flex items-center gap-2 flex-wrap justify-center">
          {isLegendary && <LegendaryCardBadge title={currentPrompt?.legendaryTitle} />}
          {activeGameId === 'truth-or-dare' && todChoice === 'double-dare' && (
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-amber-500/25 border border-amber-400 text-amber-200 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> Double Dare
            </span>
          )}
          {currentPrompt?.type && (
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-white/10 border border-white/20 text-white">
              {currentPrompt.type}
            </span>
          )}
        </div>

        <p className={`${promptFontClass} font-extrabold text-white leading-snug my-5 max-w-4xl`}>
          {currentPrompt ? `"${displayPromptText}"` : displayPromptText}
        </p>

        {/* Game-Specific Mechanics Inside Party Mode */}
        <div className="w-full max-w-2xl">
          {currentPrompt?.optionA && currentPrompt?.optionB && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-3">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playVoteSubmit();
                  setSelectedChoice('A');
                }}
                className={`p-4 rounded-2xl border text-sm font-bold ${
                  selectedChoice === 'A' ? 'border-cyan-400 bg-cyan-950/60 text-cyan-100' : 'border-white/15 bg-black/40 text-zinc-100 hover:border-cyan-400/50'
                }`}
              >
                A: {currentPrompt.optionA}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playVoteSubmit();
                  setSelectedChoice('B');
                }}
                className={`p-4 rounded-2xl border text-sm font-bold ${
                  selectedChoice === 'B' ? 'border-pink-400 bg-pink-950/60 text-pink-100' : 'border-white/15 bg-black/40 text-zinc-100 hover:border-pink-400/50'
                }`}
              >
                B: {currentPrompt.optionB}
              </button>
            </div>
          )}

          {originGameId === 'hot-takes' && (
            <div className="flex items-center justify-center gap-3 my-3">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playVoteSubmit();
                  setSelectedChoice('agree');
                }}
                className={`px-5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'agree' ? 'bg-emerald-600 border-emerald-400 text-white' : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                }`}
              >
                <ThumbsUp className="w-4 h-4" /> Agree
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playVoteSubmit();
                  setSelectedChoice('disagree');
                }}
                className={`px-5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'disagree' ? 'bg-red-600 border-red-400 text-white' : 'bg-red-950/40 border-red-500/40 text-red-200'
                }`}
              >
                <ThumbsDown className="w-4 h-4" /> Disagree
              </button>
            </div>
          )}

          {originGameId === 'red-flag-green-flag' && (
            <div className="flex flex-wrap items-center justify-center gap-2 my-3">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playVoteSubmit();
                  setSelectedChoice('red');
                }}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'red' ? 'bg-red-600 border-red-400 text-white' : 'bg-red-950/40 border-red-500/40 text-red-200'
                }`}
              >
                <Flag className="w-3.5 h-3.5 fill-current" /> Red Flag
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playVoteSubmit();
                  setSelectedChoice('green');
                }}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'green' ? 'bg-emerald-600 border-emerald-400 text-white' : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                }`}
              >
                <Flag className="w-3.5 h-3.5 fill-current" /> Green Flag
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playVoteSubmit();
                  setSelectedChoice('depends');
                }}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                  selectedChoice === 'depends' ? 'bg-amber-600 border-amber-400 text-white' : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" /> It Depends
              </button>
            </div>
          )}

          {currentPrompt?.forfeit && (
            <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/35 text-xs text-amber-100 font-semibold my-2">
              Forfeit: {currentPrompt.forfeit}
            </div>
          )}

          {currentPrompt?.discussionPrompt && (
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 my-2">
              Discuss: {currentPrompt.discussionPrompt}
            </div>
          )}
        </div>

        {/* Secret Mission with real completion reward */}
        {activeMission && (
          <div className="my-2">
            {isSecretMissionPeeking ? (
              <div className="p-4 rounded-2xl bg-teal-950/75 border border-teal-400/50 text-left animate-scale-in max-w-lg">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-300 block mb-1">
                  Secret Mission (+{activeMission.rewardPoints} pts)
                </span>
                <p className="text-sm text-white">{activeMission.mission}</p>
                <div className="flex items-center gap-3 mt-3">
                  <button
                    type="button"
                    onClick={handleCompleteSecretMission}
                    className="px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-black font-bold text-xs"
                  >
                    Mark Completed (+{activeMission.rewardPoints})
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSecretMissionPeeking(false)}
                    className="text-xs font-semibold text-teal-200 underline"
                  >
                    Hide
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsSecretMissionPeeking(true)}
                className="px-4 py-2 rounded-full border border-white/15 hover:border-teal-400/60 text-xs font-semibold text-zinc-200 hover:text-teal-200 flex items-center gap-2 transition-all"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Peek Secret Mission</span>
              </button>
            )}
          </div>
        )}

        {currentPrompt && (
          <div className="w-full max-w-md mt-4">
            <CardRatingBar prompt={currentPrompt} />
          </div>
        )}
      </div>
        );
      })()}

      {/* Controls */}
      <div className="w-full max-w-5xl flex flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          <button
            type="button"
            onClick={handleSkipPrompt}
            className="px-5 py-3.5 rounded-2xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-zinc-200 font-bold text-sm flex items-center gap-2"
          >
            <SkipForward className="w-4 h-4" />
            <span>Skip</span>
          </button>

          {config.enableChaosWheel && (
            <button
              type="button"
              onClick={handleChaosWheelTrigger}
              className="px-6 py-3.5 rounded-2xl bg-purple-900/50 border border-purple-500/55 hover:bg-purple-900/75 text-purple-100 font-bold text-sm flex items-center gap-2"
            >
              <Disc3 className="w-4 h-4 text-purple-300" />
              <span>Chaos Wheel</span>
            </button>
          )}

          {activeGameId === 'truth-or-dare' && todChoice && (
            <>
              <button
                type="button"
                onClick={() => handleNextRound('chicken')}
                className="px-5 py-3.5 rounded-2xl bg-amber-950/70 hover:bg-amber-900/80 border border-amber-500/50 text-amber-200 font-bold text-sm flex items-center gap-1.5"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Chickened Out ({config.enableScoring && activePlayer ? `${getRoundPoints('chicken')} pts` : 'Forfeit'})</span>
              </button>
              <button
                type="button"
                onClick={() => handleNextRound('pass')}
                className="px-4 py-3.5 rounded-2xl border border-emerald-500/40 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-200 font-bold text-sm flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Free Pass</span>
              </button>
            </>
          )}

          {config.enableScoring && activePlayer ? (
            <button
              type="button"
              disabled={activeGameId === 'truth-or-dare' && !todChoice}
              onClick={() => handleNextRound(true)}
              className="px-8 py-3.5 rounded-2xl bg-brand-pink hover:bg-pink-500 disabled:opacity-40 text-white font-extrabold text-sm sm:text-base shadow-neon-pink flex items-center gap-2 active:scale-95 transition-all"
            >
              <Check className="w-5 h-5" />
              <span>{activeGameId === 'truth-or-dare' ? `Did It (+${getRoundPoints('done')} pts)` : `Complete (+${10 * multiplier} pts)`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={activeGameId === 'truth-or-dare' && !todChoice}
              onClick={() => handleNextRound(false)}
              className="px-8 py-3.5 rounded-2xl bg-brand-pink hover:bg-pink-500 disabled:opacity-40 text-white font-extrabold text-sm sm:text-base shadow-neon-pink flex items-center gap-2 active:scale-95 transition-all"
            >
              <span>Next Round</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {config.enableScoring && players.length > 0 && (
          <div className="w-full flex items-center justify-center gap-2 overflow-x-auto py-1">
            {players.map((p, idx) => {
              const isCurrent = idx === activePlayerIndex % players.length;
              return (
                <div
                  key={p}
                  className={`px-3.5 py-1.5 rounded-xl border text-xs flex items-center gap-2 shrink-0 tabular-nums ${
                    isCurrent ? 'border-brand-pink/60 bg-brand-pink/20 text-white' : 'border-white/10 bg-white/[0.03] text-zinc-300'
                  }`}
                >
                  <span className="font-bold">{p}</span>
                  <span className="font-extrabold text-pink-300">{scores[p] || 0}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Chaos Wheel Modal */}
      <Modal isOpen={showChaosWheel} onClose={() => setShowChaosWheel(false)} title="Chaos Wheel" maxWidthClass="max-w-lg" borderClass="border-purple-500/40">
        <ChaosWheel
          isModal
          onClose={() => setShowChaosWheel(false)}
          onResultSelected={(result) => {
            if (result.id === 'double-points') setMultiplier(2);
          }}
        />
      </Modal>

      {/* End Party Confirmation Modal */}
      <Modal
        isOpen={showEndConfirm}
        onClose={() => setShowEndConfirm(false)}
        title="End this party?"
        description="Jump straight to the recap and final leaderboard."
        maxWidthClass="max-w-sm"
      >
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setShowEndConfirm(false)}
            className="flex-1 py-2.5 rounded-xl border border-white/15 text-zinc-200 text-sm font-semibold"
          >
            Keep Playing
          </button>
          <button
            type="button"
            onClick={handleConfirmEndParty}
            className="flex-1 py-2.5 rounded-xl bg-brand-pink text-white text-sm font-bold shadow-neon-pink"
          >
            See Recap
          </button>
        </div>
      </Modal>

      {activeMysteryCard && (
        <MysteryCardModal card={activeMysteryCard} onClose={() => setActiveMysteryCard(null)} />
      )}

      {activeSpecialCard && (
        <SpecialCardOverlay
          card={activeSpecialCard}
          activePlayerName={activePlayer || undefined}
          onAccept={() => {
            soundEffects.playSuccess();
            if (activePlayer) {
              setScores((prev) => ({ ...prev, [activePlayer]: (prev[activePlayer] || 0) + activeSpecialCard.pointsAwarded }));
            }
            setActiveSpecialCard(null);
          }}
          onSkip={() => setActiveSpecialCard(null)}
        />
      )}

      {levelUpInfo && (
        <ProgressiveLevelUpModal
          isOpen={showLevelUpModal}
          onClose={() => setShowLevelUpModal(false)}
          newCategory={levelUpInfo.newCat}
          previousCategory={levelUpInfo.prevCat}
        />
      )}
    </div>
  );
};
