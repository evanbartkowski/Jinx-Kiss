import { describe, it, expect, vi } from 'vitest';
import { ALL_DEFAULT_PROMPTS, getDefaultPromptsForGame } from '../data/prompts';

vi.mock('../config/firebase', () => ({ app: undefined, auth: undefined, db: undefined }));
import { GAMES_CONFIG } from '../data/gamesConfig';
import { votingService } from '../services/votingService';
import { CHAOS_WHEEL_SEGMENTS } from '../data/chaosWheel';
import { MYSTERY_CARDS } from '../data/mysteryCards';
import { SECRET_MISSIONS } from '../data/secretMissions';
import { achievementsService } from '../services/achievementsService';
import { favoritesService } from '../services/favoritesService';
import { ratingService } from '../services/ratingService';

describe('Twelve Playable Games & Category Filtering', () => {
  const allGameIds = Object.keys(GAMES_CONFIG) as (keyof typeof ALL_DEFAULT_PROMPTS)[];

  it('provides all twelve games in configuration', () => {
    expect(allGameIds).toHaveLength(12);
    // 12 Games
    expect(allGameIds).toContain('truth-or-dare');
    expect(allGameIds).toContain('never-have-i-ever');
    expect(allGameIds).toContain('would-you-rather');
    expect(allGameIds).toContain('hot-takes');
    expect(allGameIds).toContain('dare-roulette');
    expect(allGameIds).toContain('red-flag-green-flag');
    expect(allGameIds).toContain('truth-or-sip');
    expect(allGameIds).toContain('point-and-drink');
    expect(allGameIds).toContain('most-likely-to');
    expect(allGameIds).toContain('confessions');
    expect(allGameIds).toContain('chaos-mix');
    expect(allGameIds).toContain('hot-seat');
  });

  it('has substantial, valid prompts for every game', () => {
    allGameIds.forEach(id => {
      const prompts = ALL_DEFAULT_PROMPTS[id];
      expect(prompts).toBeDefined();
      expect(prompts.length).toBeGreaterThanOrEqual(15);
      prompts.forEach(p => {
        expect(p.text).toBeDefined();
        expect(p.category).toBeDefined();
        expect(p.gameId).toBe(id);
      });
    });
  });

  it('strictly excludes Spicy (18+) and Extreme content from Easy mode', () => {
    allGameIds.forEach(id => {
      const easyPrompts = getDefaultPromptsForGame(id, 'easy');
      easyPrompts.forEach(p => {
        expect(p.category).toBe('easy');
        expect(p.category).not.toBe('spicy');
        expect(p.category).not.toBe('extreme');
      });
    });
  });

  it('strictly isolates Spicy (18+) prompts when Spicy category is selected', () => {
    allGameIds.forEach(id => {
      const maturePrompts = getDefaultPromptsForGame(id, 'spicy');
      maturePrompts.forEach(p => {
        expect(p.category).toBe('spicy');
        expect(p.category).not.toBe('easy');
      });
    });
  });

  it('records votes and calculates accurate percentages in votingService', async () => {
    const promptId = 'test_wyr_1';
    const vote1 = await votingService.recordVote(promptId, 'A');
    expect(vote1.totalVotes).toBeGreaterThan(0);
    expect(vote1.optionAPercentage + vote1.optionBPercentage).toBe(100);

    const vote2 = await votingService.recordVote(promptId, 'B');
    expect(vote2.totalVotes).toBe(vote1.totalVotes + 1);
    expect(vote2.optionAPercentage + vote2.optionBPercentage).toBe(100);
  });

  it('saves all players who play Would You Rather and their choices', async () => {
    const promptId = 'test_wyr_players_save';
    const voteEvan = await votingService.recordVote(promptId, 'A', 'Evan');
    expect(voteEvan.recentVoters.some(v => v.name === 'Evan' && v.choice === 'A')).toBe(true);

    const voteSarah = await votingService.recordVote(promptId, 'B', 'Sarah');
    expect(voteSarah.recentVoters.some(v => v.name === 'Sarah' && v.choice === 'B')).toBe(true);

    const allPlayers = votingService.getAllPlayers();
    expect(allPlayers.some(p => p.name === 'Evan')).toBe(true);
    expect(allPlayers.some(p => p.name === 'Sarah')).toBe(true);

    // Verify accurate percentage distribution
    expect(voteSarah.optionAPercentage + voteSarah.optionBPercentage).toBe(100);
    expect(voteSarah.optionACount).toBeGreaterThanOrEqual(1);
    expect(voteSarah.optionBCount).toBeGreaterThanOrEqual(1);
  });

  it('configures exactly 12 vibrant Chaos Wheel segments with valid properties', () => {
    expect(CHAOS_WHEEL_SEGMENTS).toHaveLength(12);
    CHAOS_WHEEL_SEGMENTS.forEach(seg => {
      expect(seg.id).toBeDefined();
      expect(seg.label).toBeDefined();
      expect(seg.description).toBeDefined();
      expect(seg.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
  });

  it('provides rare mystery cards and secret missions with reward points', () => {
    expect(MYSTERY_CARDS.length).toBeGreaterThanOrEqual(6);
    expect(SECRET_MISSIONS.length).toBeGreaterThanOrEqual(5);

    SECRET_MISSIONS.forEach(mission => {
      expect(mission.mission).toBeDefined();
      expect(mission.rewardPoints).toBeGreaterThan(0);
    });
  });

  it('unlocks achievements and maintains uniqueness', () => {
    const ach = achievementsService.unlock('truth-teller');
    if (ach) {
      expect(ach.id).toBe('truth-teller');
      expect(ach.unlockedAt).toBeDefined();
    }
    expect(achievementsService.isUnlocked('truth-teller')).toBe(true);

    // Repeated unlock should return null (prevent duplicate)
    const repeat = achievementsService.unlock('truth-teller');
    expect(repeat).toBeNull();
  });

  it('adds and removes favorite prompt cards', () => {
    const samplePrompt = ALL_DEFAULT_PROMPTS['most-likely-to'][0];
    const isNowFav = favoritesService.toggleFavorite(samplePrompt);
    expect(isNowFav).toBe(true);
    expect(favoritesService.isFavorite(samplePrompt.id)).toBe(true);

    const isRemoved = favoritesService.toggleFavorite(samplePrompt);
    expect(isRemoved).toBe(false);
    expect(favoritesService.isFavorite(samplePrompt.id)).toBe(false);
  });

  it('has valid Truth or Sip prompts with forfeit instructions', () => {
    const tosPrompts = ALL_DEFAULT_PROMPTS['truth-or-sip'];
    expect(tosPrompts.length).toBeGreaterThan(0);
    tosPrompts.forEach(p => {
      expect(p.gameId).toBe('truth-or-sip');
      expect(p.text).toBeDefined();
    });
  });
});
