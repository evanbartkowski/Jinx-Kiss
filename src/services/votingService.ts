import { db } from '../config/firebase';
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';

const LOCAL_VOTES_KEY = 'jinxkiss_local_votes_v3';
const ALL_PLAYERS_KEY = 'jinxkiss_wyr_players_roster_v1';

export interface VoterRecord {
  id?: string;
  name: string;
  choice: 'A' | 'B';
  timestamp: number;
}

export interface StoredVoteData {
  optionA: number;
  optionB: number;
  voters: VoterRecord[];
  lastUpdated?: number;
}

export interface VoteStats {
  optionACount: number;
  optionBCount: number;
  totalVotes: number;
  optionAPercentage: number;
  optionBPercentage: number;
  recentVoters: VoterRecord[];
  userChoice?: 'A' | 'B';
  isSynced: boolean;
}

export interface SavedPlayerInfo {
  name: string;
  lastPlayed: number;
  totalVotes: number;
}

/**
 * Honest voting service — starts every prompt at 0 real votes with zero fabricated voter names.
 * Uses Firestore transactions when online so concurrent votes never overwrite each other.
 */
export class VotingService {
  private memoryVotes: Record<string, StoredVoteData> = {};

  private emptyVotes(): StoredVoteData {
    return { optionA: 0, optionB: 0, voters: [], lastUpdated: Date.now() };
  }

  private calculateStats(data: StoredVoteData, userChoice?: 'A' | 'B', isSynced = false): VoteStats {
    const total = data.optionA + data.optionB;
    const optionAPercentage = total > 0 ? Math.round((data.optionA / total) * 100) : 50;
    const optionBPercentage = total > 0 ? 100 - optionAPercentage : 50;

    return {
      optionACount: data.optionA,
      optionBCount: data.optionB,
      totalVotes: total,
      optionAPercentage,
      optionBPercentage,
      recentVoters: data.voters || [],
      userChoice,
      isSynced,
    };
  }

  private normalizeData(raw?: Record<string, unknown>): StoredVoteData {
    if (!raw) return this.emptyVotes();
    const optionA = typeof raw.optionA === 'number' && raw.optionA >= 0 ? Math.floor(raw.optionA) : 0;
    const optionB = typeof raw.optionB === 'number' && raw.optionB >= 0 ? Math.floor(raw.optionB) : 0;
    const voters = Array.isArray(raw.voters) ? (raw.voters as VoterRecord[]).slice(0, 60) : [];
    return {
      optionA,
      optionB,
      voters,
      lastUpdated: typeof raw.lastUpdated === 'number' ? raw.lastUpdated : Date.now(),
    };
  }

  private savePlayerToRoster(playerName: string) {
    const trimmed = playerName.trim();
    if (!trimmed || trimmed.toLowerCase() === 'you' || trimmed.toLowerCase() === 'anonymous') {
      return;
    }
    try {
      const roster = this.getAllPlayers();
      const existing = roster.find(p => p.name.toLowerCase() === trimmed.toLowerCase());
      if (existing) {
        existing.lastPlayed = Date.now();
        existing.totalVotes += 1;
      } else {
        roster.unshift({ name: trimmed, lastPlayed: Date.now(), totalVotes: 1 });
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ALL_PLAYERS_KEY, JSON.stringify(roster.slice(0, 100)));
      }
    } catch {
      // Safe fallback
    }
  }

  getAllPlayers(): SavedPlayerInfo[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(ALL_PLAYERS_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch {
      // Fallback
    }
    return [];
  }

  async recordVote(promptId: string, choice: 'A' | 'B', playerName?: string): Promise<VoteStats> {
    const effectivePlayerName = playerName?.trim() || 'You';
    const local = this.getLocalVotes();
    const current = local[promptId] ? { ...local[promptId], voters: [...(local[promptId].voters || [])] } : this.emptyVotes();

    if (choice === 'A') current.optionA += 1;
    else current.optionB += 1;

    const newVoter: VoterRecord = {
      name: effectivePlayerName,
      choice,
      timestamp: Date.now(),
    };
    current.voters = [newVoter, ...current.voters].slice(0, 60);
    current.lastUpdated = Date.now();

    local[promptId] = current;
    this.memoryVotes[promptId] = current;
    this.saveLocalVotes(local);
    this.savePlayerToRoster(effectivePlayerName);

    let synced = current;
    let isSynced = false;

    if (db) {
      try {
        const voteDocRef = doc(db, 'votes', promptId);
        synced = await runTransaction(db, async (tx) => {
          const snap = await tx.get(voteDocRef);
          const base = snap.exists() ? this.normalizeData(snap.data()) : this.emptyVotes();
          const nextA = base.optionA + (choice === 'A' ? 1 : 0);
          const nextB = base.optionB + (choice === 'B' ? 1 : 0);
          const nextVoters = [newVoter, ...base.voters].slice(0, 50);
          const payload = {
            optionA: nextA,
            optionB: nextB,
            totalVotes: nextA + nextB,
            voters: nextVoters,
            lastUpdated: Date.now(),
            serverUpdatedAt: serverTimestamp(),
          };
          tx.set(voteDocRef, payload);
          return { optionA: nextA, optionB: nextB, voters: nextVoters, lastUpdated: payload.lastUpdated };
        });
        local[promptId] = synced;
        this.saveLocalVotes(local);
        isSynced = true;
      } catch {
        isSynced = false;
      }
    }

    return this.calculateStats(synced, choice, isSynced);
  }

  getStats(promptId: string): VoteStats {
    const local = this.getLocalVotes();
    const current = local[promptId] || this.memoryVotes[promptId] || this.emptyVotes();
    return this.calculateStats(current, undefined, false);
  }

  async fetchStats(promptId: string): Promise<VoteStats> {
    if (db) {
      try {
        const voteDocRef = doc(db, 'votes', promptId);
        const snap = await getDoc(voteDocRef);
        if (snap.exists()) {
          const merged = this.normalizeData(snap.data());
          this.memoryVotes[promptId] = merged;
          const local = this.getLocalVotes();
          local[promptId] = merged;
          this.saveLocalVotes(local);
          return this.calculateStats(merged, undefined, true);
        }
        return this.calculateStats(this.emptyVotes(), undefined, true);
      } catch {
        // Offline fallback
      }
    }
    return this.getStats(promptId);
  }

  private getLocalVotes(): Record<string, StoredVoteData> {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(LOCAL_VOTES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, Record<string, unknown>>;
          const result: Record<string, StoredVoteData> = {};
          for (const key in parsed) {
            result[key] = this.normalizeData(parsed[key]);
          }
          return result;
        }
      }
    } catch {
      // Fallback to memory
    }
    return this.memoryVotes;
  }

  private saveLocalVotes(votes: Record<string, StoredVoteData>) {
    this.memoryVotes = votes;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LOCAL_VOTES_KEY, JSON.stringify(votes));
      }
    } catch {
      // Ignore quota errors
    }
  }
}

export const votingService = new VotingService();
