import { describe, it, expect, vi } from 'vitest';
import { multiplayerService, extractRoomCode } from '../services/multiplayerService';

vi.mock('../config/firebase', () => ({ app: undefined, auth: undefined, db: undefined }));
import { PartyModeConfig } from '../types/game';

describe('Realtime Multiplayer Party Rooms', () => {
  const dummyConfig: PartyModeConfig = {
    playerNames: ['HostAlex'],
    selectedGames: ['truth-or-dare', 'most-likely-to', 'hot-takes'],
    categories: ['easy', 'medium'],
    roundCount: 10,
    enableChaosWheel: true,
    enableMysteryCards: true,
    enableScoring: true,
    timerSeconds: 30,
    contentBoundary: 'all',
  };

  it('creates a room with a 5-character alphanumeric code and sets up the host', async () => {
    const { roomCode, playerId } = await multiplayerService.createRoom('HostAlex', dummyConfig);
    expect(roomCode).toHaveLength(5);
    expect(playerId).toBeDefined();

    let roomSnapshot: any = null;
    const unsub = multiplayerService.subscribeToRoom(roomCode, (room) => {
      roomSnapshot = room;
    });

    expect(roomSnapshot).toBeDefined();
    expect(roomSnapshot.roomCode).toBe(roomCode);
    expect(roomSnapshot.hostName).toBe('HostAlex');
    expect(roomSnapshot.status).toBe('lobby');

    unsub();
  });

  it('allows guests to join with a display name', async () => {
    const { roomCode } = await multiplayerService.createRoom('HostAlex', dummyConfig);
    const joinRes = await multiplayerService.joinRoom(roomCode, 'GuestJordan');

    expect(joinRes.success).toBe(true);
    expect(joinRes.playerId).toBeDefined();

    let playerList: any[] = [];
    const unsub = multiplayerService.subscribeToPlayers(roomCode, (players) => {
      playerList = players;
    });

    expect(playerList.length).toBeGreaterThanOrEqual(2);
    expect(playerList.some(p => p.name === 'GuestJordan')).toBe(true);
    expect(playerList.some(p => p.isHost)).toBe(true);

    unsub();
  });

  it('records votes, allows host reveal, and advances round while resetting votes', async () => {
    const { roomCode } = await multiplayerService.createRoom('HostAlex', dummyConfig);
    const { playerId: guestId } = await multiplayerService.joinRoom(roomCode, 'GuestSam');

    // Start game
    await multiplayerService.startRoomGame(roomCode, {
      id: 'p-1',
      gameId: 'would-you-rather',
      category: 'medium',
      text: 'Sample prompt',
    });

    // Guest submits vote
    await multiplayerService.submitVote(roomCode, guestId, 'Option A');

    let players: any[] = [];
    multiplayerService.subscribeToPlayers(roomCode, (list) => {
      players = list;
    });

    const sam = players.find(p => p.id === guestId);
    expect(sam?.hasSubmitted).toBe(true);
    expect(sam?.currentVote).toBe('Option A');

    // Host reveals
    await multiplayerService.revealResults(roomCode);

    let currentRoom: any = null;
    multiplayerService.subscribeToRoom(roomCode, (r) => {
      currentRoom = r;
    });
    expect(currentRoom.revealResults).toBe(true);

    // Host advances round
    await multiplayerService.nextRound(roomCode, 'most-likely-to', {
      id: 'p-2',
      gameId: 'most-likely-to',
      category: 'medium',
      text: 'Next prompt',
    }, 2);

    expect(currentRoom.currentRound).toBe(2);
    expect(currentRoom.revealResults).toBe(false);

    const samAfter = players.find(p => p.id === guestId);
    expect(samAfter?.currentVote).toBeNull();
    expect(samAfter?.hasSubmitted).toBe(false);
  });

  it('allows host to kick players', async () => {
    const { roomCode } = await multiplayerService.createRoom('HostAlex', dummyConfig);
    const { playerId: guestId } = await multiplayerService.joinRoom(roomCode, 'DisruptivePlayer');

    let players: any[] = [];
    const unsub = multiplayerService.subscribeToPlayers(roomCode, (list) => {
      players = list;
    });

    expect(players.some(p => p.id === guestId)).toBe(true);

    await multiplayerService.kickPlayer(roomCode, guestId);

    expect(players.some(p => p.id === guestId)).toBe(false);

    unsub();
  });

  it('extracts 5-character room codes from invite URLs and messy input', () => {
    expect(extractRoomCode('https://jinxkiss.com/#/room/abcde')).toBe('ABCDE');
    expect(extractRoomCode('  jinx8 ')).toBe('JINX8');
    expect(extractRoomCode('https://jinxkiss-cfbaf.web.app/#/room/Q7M9K?foo=1')).toBe('Q7M9K');
  });

  it('deduplicates player display names and rejects missing rooms', async () => {
    const missing = await multiplayerService.joinRoom('ZZZZZ', 'Ghost');
    expect(missing.success).toBe(false);
    expect(missing.error).toMatch(/not found/i);

    const { roomCode } = await multiplayerService.createRoom('Alex', dummyConfig);
    const second = await multiplayerService.joinRoom(roomCode, 'alex');
    expect(second.success).toBe(true);
    expect(second.playerName).toBe('alex 2');
  });

  it('supports TV-only host, host transfer on leave, outcomes, and podium reset', async () => {
    const { roomCode, playerId: hostId } = await multiplayerService.createRoom(
      'LivingRoomTV',
      dummyConfig,
      'in-person',
      { isSpectator: true, avatarEmoji: '📺', avatarColor: '#A855F7' }
    );
    const { playerId: p1 } = await multiplayerService.joinRoom(roomCode, 'Jordan');
    const { playerId: p2 } = await multiplayerService.joinRoom(roomCode, 'Casey');

    let latestRoom: any = null;
    let latestPlayers: any[] = [];
    const unsubR = multiplayerService.subscribeToRoom(roomCode, (r) => { latestRoom = r; });
    const unsubP = multiplayerService.subscribeToPlayers(roomCode, (list) => { latestPlayers = list; });

    expect(latestPlayers.find((p) => p.id === hostId)?.isSpectator).toBe(true);

    // Record chicken out & done outcomes
    await multiplayerService.recordOutcome(roomCode, p1, 4, { type: 'done', playerName: 'Jordan', delta: 4, seq: 1 });
    await multiplayerService.recordOutcome(roomCode, p2, -1, { type: 'chicken', playerName: 'Casey', delta: -1, seq: 2 });
    expect(latestPlayers.find((p) => p.id === p1)?.score).toBe(4);
    expect(latestPlayers.find((p) => p.id === p2)?.score).toBe(0); // Clamped at 0
    expect(latestRoom.lastOutcome?.type).toBe('chicken');

    // Finish -> podium -> return to lobby resets scores to 0
    await multiplayerService.finishGame(roomCode);
    expect(latestRoom.status).toBe('finished');
    await multiplayerService.returnToLobby(roomCode);
    expect(latestRoom.status).toBe('lobby');
    expect(latestPlayers.every((p) => p.score === 0)).toBe(true);

    // Host leaves -> transfers host to a non-spectator player
    await multiplayerService.leaveRoom(roomCode, hostId);
    expect(latestRoom.hostId).not.toBe(hostId);
    expect(latestPlayers.some((p) => p.id === latestRoom.hostId && p.isHost)).toBe(true);

    // Remaining players leave -> closes room
    const remainingIds = latestPlayers.map((p) => p.id);
    for (const id of remainingIds) {
      await multiplayerService.leaveRoom(roomCode, id);
    }
    expect(latestRoom.status).toBe('ended');

    unsubR();
    unsubP();
  });
});

