import { describe, expect, it, vi } from 'vitest';
import { formatPromptText, getDynamicPromptFontClass } from '../utils/promptTemplates';
import { getTruthOrDareStats, TRUTH_OR_DARE_SOURCES } from '../data/prompts/truthOrDareCatalog';
import { multiplayerService } from '../services/multiplayerService';

vi.mock('../config/firebase', () => ({ db: undefined }));

describe('Truth or Dare upgrades', () => {
  it('injects real player names and avoids targeting the active player', () => {
    const out = formatPromptText('Ask {target} a question and let {other} judge it.', {
      players: ['Alex', 'Jordan', 'Taylor'],
      activePlayer: 'Alex',
      seed: 'card-1',
    });
    expect(out).not.toContain('{target}');
    expect(out).not.toContain('{other}');
    expect(out).not.toContain('Alex');
    expect(out).toMatch(/Jordan|Taylor/);
  });

  it('replaces physical seating phrases with names in-person or willing player online', () => {
    const inPerson = formatPromptText('Text the person to your left a compliment.', {
      players: ['Alex', 'Jordan'],
      activePlayer: 'Alex',
      playMode: 'in-person',
      seed: 'seat-1',
    });
    expect(inPerson).toBe('Text Jordan a compliment.');

    const online = formatPromptText('Stare at the person across from you for 10 seconds.', {
      players: [],
      playMode: 'online',
      seed: 'seat-2',
    });
    expect(online).toBe('Stare at a willing player for 10 seconds.');
  });

  it('steps down dynamic prompt font sizes for longer text', () => {
    expect(getDynamicPromptFontClass('Short dare.')).toBe('text-2xl sm:text-4xl md:text-5xl');
    expect(getDynamicPromptFontClass('a'.repeat(110))).toBe('text-xl sm:text-3xl md:text-4xl');
    expect(getDynamicPromptFontClass('a'.repeat(170))).toBe('text-lg sm:text-2xl md:text-3xl');
  });

  it('aggregates Truth or Dare stats across all contributing source files', () => {
    expect(TRUTH_OR_DARE_SOURCES.inPerson.length).toBeGreaterThan(5);
    const inPersonStats = getTruthOrDareStats('in-person');
    const onlineStats = getTruthOrDareStats('online');
    expect(inPersonStats.total).toBe(inPersonStats.truths + inPersonStats.dares);
    expect(onlineStats.total).toBe(onlineStats.truths + onlineStats.dares);
    for (const cat of ['easy', 'medium', 'couples', 'spicy', 'extreme'] as const) {
      expect(inPersonStats.byCategory[cat].total).toBeGreaterThan(0);
      expect(onlineStats.byCategory[cat].total).toBeGreaterThan(0);
    }
  });

  it('supports Truth/Dare/Double Dare voting phases in multiplayer rooms', async () => {
    const { roomCode, playerId } = await multiplayerService.createRoom('Alex', {
      playerNames: ['Alex'],
      selectedGames: ['truth-or-dare'],
      categories: ['easy'],
      roundCount: 10,
      enableChaosWheel: false,
      enableMysteryCards: false,
      enableScoring: true,
      timerSeconds: 30,
      contentBoundary: 'clean',
    });

    let latestRoom: any = null;
    const unsub = multiplayerService.subscribeToRoom(roomCode, (r) => { latestRoom = r; });

    await multiplayerService.startTruthOrDareChoice(roomCode, 1);
    expect(latestRoom?.todPhase).toBe('choosing');
    expect(latestRoom?.currentPrompt).toBeNull();

    await multiplayerService.submitVote(roomCode, playerId, 'Double Dare');
    await multiplayerService.activateTruthOrDarePrompt(
      roomCode,
      'double-dare',
      { id: 'd1', gameId: 'truth-or-dare', category: 'easy', type: 'dare', text: 'Do 5 jumping jacks!' },
      20
    );
    expect(latestRoom?.todPhase).toBe('active');
    expect(latestRoom?.todChoice).toBe('double-dare');
    expect(latestRoom?.currentPrompt?.text).toBe('Do 5 jumping jacks!');

    unsub();
  });
});
