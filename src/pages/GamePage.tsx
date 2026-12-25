import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { GameId, GameCategory, PromptItem } from '../types/game';
import { CustomDeck } from '../types/deck';
import { GAMES_CONFIG } from '../data/gamesConfig';
import { getPromptsForGame } from '../data/prompts';
import { adminService } from '../services/adminService';
import { sessionService } from '../services/sessionService';
import { useGameSettings } from '../context/GameSettingsContext';
import { GameShell } from '../components/games/GameShell';
import { GameModeSelectScreen } from '../components/games/GameModeSelectScreen';
import { filterPromptsForScope } from '../utils/promptValidation';
import { requiresAdultConfirmation } from '../utils/contentPolicy';
import { AgeConfirmationModal } from '../components/common/AgeConfirmationModal';
import { ProgressiveLevelUpModal } from '../components/common/ProgressiveLevelUpModal';
import { advanceProgressiveRound, ProgressiveDifficultyState } from '../utils/progressiveDifficulty';
import { PlayingDeckProvider } from '../context/PlayingDeckContext';
import { usePlayingDeckUpdates } from '../hooks/usePlayingDeckUpdates';
import { usePromptContentVersion } from '../hooks/useLivePrompt';
import { getCachedPromptOverrides, mergePromptOverrides } from '../utils/promptOverrides';

import { TruthOrDareGame } from '../components/games/TruthOrDareGame';
import { NeverHaveIEverGame } from '../components/games/NeverHaveIEverGame';
import { WouldYouRatherGame } from '../components/games/WouldYouRatherGame';
import { HotTakesGame } from '../components/games/HotTakesGame';
import { DareRouletteGame } from '../components/games/DareRouletteGame';
import { RedFlagGreenFlagGame } from '../components/games/RedFlagGreenFlagGame';
import { TruthOrSipGame } from '../components/games/TruthOrSipGame';
import { PointAndDrinkGame } from '../components/games/PointAndDrinkGame';
import { MostLikelyToGame } from '../components/games/MostLikelyToGame';
import { ConfessionsGame } from '../components/games/ConfessionsGame';
import { ChaosMixGame } from '../components/games/ChaosMixGame';
import { HotSeatGame } from '../components/games/HotSeatGame';

interface GamePageProps {
  gameId: GameId;
  customDeck?: CustomDeck | null;
  onExit: () => void;
}

export const GamePage: React.FC<GamePageProps> = ({ gameId, customDeck: initialDeck, onExit }) => {
  const customDeck = usePlayingDeckUpdates(initialDeck);
  const contentVersion = usePromptContentVersion();
  const { selectedCategory, setSelectedCategory, savedPlayers, setSavedPlayers, playMode, setPlayMode, isAgeConfirmed, confirmAge } = useGameSettings();
  const [gameKey, setGameKey] = useState(0);
  const [isSelectingMode, setIsSelectingMode] = useState<boolean>(!customDeck);

  // Wired Progressive Difficulty for solo games
  const [progressiveState, setProgressiveState] = useState<ProgressiveDifficultyState>({
    enabled: false,
    currentCategory: selectedCategory,
    initialCategory: selectedCategory,
    roundsPerLevel: 5,
    roundsCompletedAtTier: 0,
    totalProgressiveRounds: 0,
    isPaused: false,
    hasJustLeveledUp: false,
  });
  const [levelUpInfo, setLevelUpInfo] = useState<{ newCat: GameCategory; prevCat: GameCategory } | null>(null);

  const historyKey = customDeck ? customDeck.id : `${playMode}_${gameId}_${selectedCategory}`;
  const historyKeyRef = useRef(historyKey);
  historyKeyRef.current = historyKey;

  const promptScope = `${gameId}_${selectedCategory}_${playMode}_${customDeck?.id || 'official'}_${gameKey}`;
  const [loadedPrompts, setPrompts] = useState<PromptItem[]>(() => {
    if (customDeck) {
      const deckMode = customDeck.playMode || 'in-person';
      const deckCards = customDeck.cards.map((card) => ({ ...card, playMode: card.playMode || deckMode }));
      const validCards = filterPromptsForScope(deckCards, gameId, selectedCategory, deckMode);
      return sessionService.filterUnseenCards(customDeck.id, validCards);
    }
    const base = getPromptsForGame(gameId, selectedCategory, playMode);
    return sessionService.filterUnseenCards(historyKey, base);
  });

  const prompts = useMemo(() => {
    if (customDeck) {
      const mode = customDeck.playMode || 'in-person';
      const cards = customDeck.cards.map((card) => ({
        ...card,
        playMode: card.playMode || mode,
        ...(gameId === 'chaos-mix' && card.gameId !== 'chaos-mix' ? { originGameId: card.gameId, gameId } : {}),
      }));
      return filterPromptsForScope(cards, gameId, selectedCategory, mode);
    }
    const pool = mergePromptOverrides(loadedPrompts, getCachedPromptOverrides(), playMode);
    const scoped = gameId === 'chaos-mix'
      ? pool.map((card) => ({ ...card, originGameId: card.originGameId || card.gameId, gameId }))
      : pool;
    return filterPromptsForScope(scoped, gameId, selectedCategory, playMode);
  }, [loadedPrompts, customDeck, gameId, selectedCategory, playMode, contentVersion]);

  const [loadedScope, setLoadedScope] = useState<string | null>(() => promptScope);

  useEffect(() => {
    if (customDeck) {
      setSelectedCategory(customDeck.gameMode || customDeck.cards[0]?.category || 'medium');
      setPlayMode(customDeck.playMode || 'in-person');
    }
  }, [customDeck?.id]);

  // Observe card draws via session history so every solo game tracks seen cards without repeats
  useEffect(() => {
    if (isSelectingMode || prompts.length === 0) return;
    // Record initial prompt on mount so refreshing advances past card #1
    sessionService.markCardSeen(historyKey, prompts[0].id);
  }, [isSelectingMode, historyKey, gameKey]);

  const handleCardAdvanced = useCallback((cardId?: string) => {
    if (cardId) sessionService.markCardSeen(historyKeyRef.current, cardId);
    setProgressiveState((prev) => {
      if (!prev.enabled || prev.isPaused) return prev;
      const { newState, didLevelUp, newCategory } = advanceProgressiveRound(prev);
      if (didLevelUp) {
        if (requiresAdultConfirmation(newCategory) && !isAgeConfirmed) {
          return { ...prev, isPaused: true };
        }
        setLevelUpInfo({ prevCat: prev.currentCategory, newCat: newCategory });
        setSelectedCategory(newCategory);
      }
      return newState;
    });
  }, [isAgeConfirmed, setSelectedCategory]);

  const baseMetadata = GAMES_CONFIG[gameId] || GAMES_CONFIG['truth-or-dare'];
  const metadata = customDeck
    ? {
        ...baseMetadata,
        title: customDeck.title,
        tagline: customDeck.description || baseMetadata.tagline,
        themeColor: customDeck.themeColor || baseMetadata.themeColor,
        applicableCategories: baseMetadata.applicableCategories.filter((cat) => customDeck.cards.some((card) => card.category === cat)),
      }
    : baseMetadata;

  useEffect(() => {
    let cancelled = false;
    if (customDeck) {
      const deckMode = customDeck.playMode || 'in-person';
      const deckCards = customDeck.cards.map((card) => ({ ...card, playMode: card.playMode || deckMode }));
      const validCards = filterPromptsForScope(deckCards, gameId, selectedCategory, deckMode);
      const unseen = sessionService.filterUnseenCards(customDeck.id, validCards);
      setPrompts(unseen);
      setLoadedScope(promptScope);
      setIsSelectingMode(false);
      sessionService.saveActiveSession({
        mode: 'solo',
        playMode,
        gameId,
        category: selectedCategory,
        customDeckId: customDeck.id,
        customDeckTitle: customDeck.title,
        players: savedPlayers,
        currentRound: 1,
      });
      return;
    }

    const loadPrompts = async () => {
      const base = getPromptsForGame(gameId, selectedCategory, playMode);
      let rawPool: PromptItem[] = base;
      try {
        const overrides = await adminService.getAllPromptsForManager(gameId, selectedCategory, playMode);
        rawPool = filterPromptsForScope(overrides, gameId, selectedCategory, playMode);
      } catch {
        rawPool = base;
      }

      if (cancelled) return;
      rawPool = filterPromptsForScope(rawPool, gameId, selectedCategory, playMode);
      const deduplicated = sessionService.filterUnseenCards(historyKey, rawPool);
      setPrompts(deduplicated);
      setLoadedScope(promptScope);

      const existing = sessionService.getActiveSession();
      const isSameSession = existing && existing.gameId === gameId && existing.category === selectedCategory && existing.playMode === playMode;
      sessionService.saveActiveSession({
        mode: 'solo',
        playMode,
        gameId,
        category: selectedCategory,
        players: savedPlayers.length > 0 ? savedPlayers : (isSameSession ? existing.players : []),
        currentRound: isSameSession ? existing.currentRound : 1,
      });
    };

    void loadPrompts();
    return () => {
      cancelled = true;
    };
  }, [gameId, selectedCategory, customDeck?.id, gameKey, playMode]);

  const handleRestart = () => {
    setGameKey((prev) => prev + 1);
  };

  const handleShuffle = () => {
    sessionService.resetCardHistory(historyKey);
    setGameKey((prev) => prev + 1);
  };

  const handleSelectMode = (cat: GameCategory, progressive?: boolean) => {
    setSelectedCategory(cat);
    setProgressiveState({
      enabled: !!progressive,
      currentCategory: cat,
      initialCategory: cat,
      roundsPerLevel: 5,
      roundsCompletedAtTier: 0,
      totalProgressiveRounds: 0,
      isPaused: false,
      hasJustLeveledUp: false,
    });
    setIsSelectingMode(false);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (isSelectingMode && !customDeck) {
    return (
      <GameModeSelectScreen
        metadata={metadata}
        onSelectCategory={handleSelectMode}
        onBack={onExit}
      />
    );
  }

  if (requiresAdultConfirmation(selectedCategory) && !isAgeConfirmed) {
    return <AgeConfirmationModal isOpen onConfirm={confirmAge} onCancel={onExit} />;
  }

  const renderActiveGame = () => {
    if (loadedScope !== promptScope) {
      return <p role="status" className="text-zinc-300 text-sm">Loading cards…</p>;
    }
    if (prompts.length === 0) {
      return (
        <div className="text-center py-12 glass-panel rounded-3xl p-8 border border-white/10 max-w-md mx-auto">
          <p className="text-base font-bold text-white mb-2">No prompts found for this category.</p>
          <p className="text-xs text-zinc-300 mb-5">Try another difficulty or suggest a new card.</p>
          <button
            type="button"
            onClick={() => setIsSelectingMode(true)}
            className="px-5 py-2.5 rounded-xl bg-brand-pink/20 border border-brand-pink/50 text-pink-200 text-xs font-bold"
          >
            Choose Another Difficulty
          </button>
        </div>
      );
    }

    const compKey = promptScope;

    switch (gameId) {
      case 'truth-or-dare':
        return <TruthOrDareGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'never-have-i-ever':
        return <NeverHaveIEverGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'would-you-rather':
        return <WouldYouRatherGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'hot-takes':
        return <HotTakesGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'dare-roulette':
        return <DareRouletteGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'red-flag-green-flag':
        return <RedFlagGreenFlagGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'truth-or-sip':
        return <TruthOrSipGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'point-and-drink':
        return <PointAndDrinkGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'most-likely-to':
        return <MostLikelyToGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'confessions':
        return <ConfessionsGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'chaos-mix':
        return <ChaosMixGame key={compKey} prompts={prompts} players={savedPlayers} />;
      case 'hot-seat':
        return <HotSeatGame key={compKey} prompts={prompts} players={savedPlayers} />;
      default:
        return <TruthOrDareGame key={compKey} prompts={prompts} players={savedPlayers} />;
    }
  };

  return (
    <PlayingDeckProvider value={customDeck || undefined}>
      <GameShell
        metadata={metadata}
        category={selectedCategory}
        onCategoryChange={(cat) => {
          setSelectedCategory(cat);
          setProgressiveState((prev) => ({ ...prev, currentCategory: cat, roundsCompletedAtTier: 0 }));
        }}
        onChangeMode={() => {
          setIsSelectingMode(true);
          if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onExit={onExit}
        onRestart={handleRestart}
        onShuffle={handleShuffle}
        players={savedPlayers}
        onUpdatePlayers={setSavedPlayers}
        progressiveBadge={
          progressiveState.enabled
            ? `Ramp ${progressiveState.roundsCompletedAtTier}/${progressiveState.roundsPerLevel}`
            : undefined
        }
        onAdvanceProgressive={() => handleCardAdvanced()}
        supportsNonalcoholic={
          gameId === 'truth-or-sip' || gameId === 'point-and-drink' || gameId === 'never-have-i-ever'
        }
      >
        {renderActiveGame()}
      </GameShell>

      {levelUpInfo && (
        <ProgressiveLevelUpModal
          isOpen
          newCategory={levelUpInfo.newCat}
          previousCategory={levelUpInfo.prevCat}
          onClose={() => setLevelUpInfo(null)}
        />
      )}
    </PlayingDeckProvider>
  );
};
