import { describe, expect, it, vi } from 'vitest';
import { getPromptsForGame } from '../data/prompts';
import { GAMES_CONFIG } from '../data/gamesConfig';
import { UNHINGED_PROMPTS, ONLINE_UNHINGED_PROMPTS, UNHINGED_LEGENDARY_CARDS, ONLINE_UNHINGED_LEGENDARY_CARDS } from '../data/prompts/unhinged';
import { GameId, PartyModeConfig, PlayMode } from '../types/game';
import { getPartyCategories, getPartyPromptPool, getPartyProgressionLadder } from '../utils/partyPrompts';
import { partyRequiresAdultConfirmation, requiresAdultConfirmation } from '../utils/contentPolicy';
import { getPromptValidationErrors } from '../utils/promptValidation';
import { advanceProgressiveRound, ProgressiveDifficultyState } from '../utils/progressiveDifficulty';
import { RESEARCHED_PROMPTS } from '../data/prompts/researchedPrompts';

vi.mock('../config/firebase', () => ({ db: undefined }));
const games = (Object.keys(GAMES_CONFIG) as GameId[]).filter(game => game !== 'chaos-mix');
const config: PartyModeConfig = { playerNames: ['Sam', 'Jo'], selectedGames: games, categories: ['extreme'], roundCount: 10, enableChaosWheel: false, enableMysteryCards: false, enableScoring: false, timerSeconds: 0, contentBoundary: 'all' };

describe('Unhinged cards merged into Extreme', () => {
  for (const mode of ['in-person', 'online'] as PlayMode[]) {
    it(`includes every ${mode} unhinged card inside the extreme category`, () => {
      const source = [
        ...(mode === 'online' ? ONLINE_UNHINGED_PROMPTS : UNHINGED_PROMPTS),
        ...RESEARCHED_PROMPTS.filter(p => p.category === 'extreme' && p.playMode === mode),
      ];
      const expectedIds = new Set(source.map(p => p.id));
      for (const game of games) {
        const pool = getPromptsForGame(game, 'extreme', mode);
        expect(pool.length, game).toBeGreaterThanOrEqual(20);
        expect(source.filter(p => p.gameId === game).every(p => pool.some(c => c.id === p.id)), game).toBe(true);
        expect(pool.every(p => p.category === 'extreme' && p.gameId === game && (p.playMode || 'in-person') === mode)).toBe(true);
        expect(pool.flatMap(getPromptValidationErrors)).toEqual([]);
      }
      const chaos = getPromptsForGame('chaos-mix', 'extreme', mode);
      expect([...expectedIds].every(id => chaos.some(c => c.id === id))).toBe(true);
      expect(chaos.every(p => p.originGameId && p.originGameId !== 'chaos-mix')).toBe(true);
    });
  }

  it('keeps remote and local writing distinct and merges the rare pool into extreme', () => {
    const local = new Set(UNHINGED_PROMPTS.map(p => p.text.toLowerCase()));
    expect(ONLINE_UNHINGED_PROMPTS.some(p => local.has(p.text.toLowerCase()))).toBe(false);
    for (const card of [...UNHINGED_LEGENDARY_CARDS, ...ONLINE_UNHINGED_LEGENDARY_CARDS]) {
      expect(card.isLegendary).toBe(true);
      expect(card.category).toBe('extreme');
      expect(getPromptValidationErrors(card)).toEqual([]);
    }
  });
});

describe('Adult category boundaries', () => {
  it('requires adult confirmation for Spicy (18+), Extreme, adult rooms, and progression into adult tiers', () => {
    expect(requiresAdultConfirmation('extreme')).toBe(true);
    expect(requiresAdultConfirmation('spicy')).toBe(true);
    expect(requiresAdultConfirmation('easy')).toBe(false);
    expect(partyRequiresAdultConfirmation(config)).toBe(true);
    expect(partyRequiresAdultConfirmation({ ...config, categories: ['easy'], enableProgressiveDifficulty: true })).toBe(true);
    expect(partyRequiresAdultConfirmation({ ...config, contentBoundary: 'clean', enableProgressiveDifficulty: true })).toBe(false);
  });

  it('allows non-graphic adult subject matter in Extreme without weakening Easy', () => {
    const card = UNHINGED_PROMPTS.find(p => /sex life/.test(p.text))!;
    expect(card).toBeDefined();
    expect(getPromptValidationErrors(card)).toEqual([]);
    expect(getPromptValidationErrors({ ...card, category: 'easy' }).length).toBeGreaterThan(0);
    expect(getPromptValidationErrors({ ...card, category: 'medium' }).length).toBeGreaterThan(0);
  });

  it('excludes adult tiers from Clean pools even when requested explicitly', () => {
    const clean = { ...config, contentBoundary: 'clean' as const };
    expect(getPartyCategories(clean, 'extreme')).toEqual(['easy']);
    for (const game of games) {
      const pool = getPartyPromptPool(game, clean, 'extreme');
      expect(pool.length).toBeGreaterThan(0);
      expect(pool.some(p => requiresAdultConfirmation(p.category))).toBe(false);
    }
  });

  it('cannot progress a Clean or Kids party into adult tiers', () => {
    for (const contentBoundary of ['clean', 'kids-only'] as const) {
      const ladder = getPartyProgressionLadder({ ...config, contentBoundary });
      let state: ProgressiveDifficultyState = { enabled: true, currentCategory: 'easy', initialCategory: 'easy', roundsPerLevel: 1, roundsCompletedAtTier: 0, totalProgressiveRounds: 0, isPaused: false, hasJustLeveledUp: false };
      for (let round = 0; round < 50; round++) {
        state = advanceProgressiveRound(state, ladder).newState;
        expect(requiresAdultConfirmation(state.currentCategory)).toBe(false);
      }
    }
  });
});
