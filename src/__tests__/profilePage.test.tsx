import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfilePage } from '../pages/ProfilePage';
import { deckService } from '../services/deckService';
import { submissionService } from '../services/submissionService';

const mockUser = {
  current: {
    uid: 'u1',
    username: 'TestUser',
    role: 'user' as const,
    createdAt: { seconds: 1735000000 } as unknown as number,
  },
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    currentUser: mockUser.current,
    logout: vi.fn(),
    changePassword: vi.fn(),
    deleteAccount: vi.fn(),
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

describe('ProfilePage resilience', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    localStorage.clear();
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('renders cleanly with corrupted storage, Firestore timestamp, and rejected stats calls', async () => {
    localStorage.setItem('jinx_unlocked_achievements', '{"not":"an array"}');
    localStorage.setItem('jinx_favorite_cards', '42');
    vi.spyOn(deckService, 'getUserDecks').mockRejectedValue(new Error('offline'));
    vi.spyOn(submissionService, 'getUserSubmissions').mockRejectedValue(new Error('offline'));

    await act(async () => {
      root.render(<ProfilePage onNavigate={() => {}} />);
    });

    expect(container.textContent).toContain('@TestUser');
    expect(container.textContent).toContain('Achievements');
    expect(container.textContent).toContain('Favorite Cards (0)');
  });

  it('handles missing username safely without throwing', async () => {
    mockUser.current = { uid: 'u2', username: undefined as any, role: 'user', createdAt: 1735000000000 };
    vi.spyOn(deckService, 'getUserDecks').mockResolvedValue([]);
    vi.spyOn(submissionService, 'getUserSubmissions').mockResolvedValue([]);

    await act(async () => {
      root.render(<ProfilePage onNavigate={() => {}} />);
    });

    expect(container.textContent).toContain('@Player');
  });
});
