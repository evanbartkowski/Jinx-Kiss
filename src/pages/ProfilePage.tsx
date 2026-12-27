import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { deckService } from '../services/deckService';
import { submissionService } from '../services/submissionService';
import { achievementsService } from '../services/achievementsService';
import { favoritesService } from '../services/favoritesService';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { PromptItem } from '../types/game';
import { User, Calendar, Layers, Sparkles, Lock, Trash2, LogOut, CheckCircle2, Trophy, Heart } from 'lucide-react';

function formatMemberSince(value: unknown): string {
  try {
    let date: Date;
    if (typeof value === 'number' || typeof value === 'string') {
      date = new Date(value);
    } else if (value && typeof value === 'object') {
      const ts = value as { toDate?: () => Date; seconds?: number; _seconds?: number };
      if (typeof ts.toDate === 'function') date = ts.toDate();
      else if (typeof ts.seconds === 'number') date = new Date(ts.seconds * 1000);
      else if (typeof ts._seconds === 'number') date = new Date(ts._seconds * 1000);
      else return 'Recently';
    } else {
      return 'Recently';
    }
    return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleDateString();
  } catch {
    return 'Recently';
  }
}

export const ProfilePage: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { currentUser, logout, changePassword, deleteAccount } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState({
    decksCreated: 0,
    decksPublished: 0,
    pendingPrompts: 0,
    approvedPrompts: 0,
  });
  const [favorites, setFavorites] = useState<PromptItem[]>([]);
  const achievements = (() => {
    try {
      const list = achievementsService.getAll();
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  })();

  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  useEffect(() => {
    try {
      const favs = favoritesService.getFavorites();
      setFavorites(Array.isArray(favs) ? favs : []);
    } catch {
      setFavorites([]);
    }
    if (!currentUser?.uid) return;
    let cancelled = false;
    const fetchStats = async () => {
      try {
        const [userDecks, userSubs] = await Promise.all([
          deckService.getUserDecks(currentUser.uid).catch(() => []),
          submissionService.getUserSubmissions(currentUser.uid).catch(() => []),
        ]);
        if (cancelled) return;
        const safeDecks = Array.isArray(userDecks) ? userDecks : [];
        const safeSubs = Array.isArray(userSubs) ? userSubs : [];
        setStats({
          decksCreated: safeDecks.length,
          decksPublished: safeDecks.filter((d) => d?.visibility === 'public').length,
          pendingPrompts: safeSubs.filter((s) => s?.status === 'pending').length,
          approvedPrompts: safeSubs.filter((s) => s?.status === 'approved').length,
        });
      } catch {
        // Keep zero defaults if stats fetch fails offline
      }
    };
    void fetchStats();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.uid]);

  if (!currentUser) {
    return (
      <div className="text-center py-24 text-zinc-300">
        Please sign in to view your profile.
      </div>
    );
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 4) {
      showToast('New password must be at least 4 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    try {
      await changePassword(oldPassword, newPassword);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsChangingPassword(false);
    } catch {
      // Toast shown in context
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await deleteAccount(deletePassword);
      setIsDeleteModalOpen(false);
      onNavigate('home');
    } catch {
      // Toast shown in context
    }
  };

  const handleRemoveFavorite = (card: PromptItem) => {
    favoritesService.toggleFavorite(card);
    setFavorites(favoritesService.getFavorites());
    showToast('Removed from favorites', 'info');
  };

  const displayUsername = typeof currentUser.username === 'string' && currentUser.username.trim()
    ? currentUser.username.trim()
    : 'Player';

  return (
    <div className="w-full max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-8">
      {/* Header */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-brand-violet/35 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="w-20 h-20 rounded-3xl bg-brand-pink flex items-center justify-center text-3xl font-extrabold text-white shadow-neon-pink shrink-0">
          {displayUsername.substring(0, 1).toUpperCase()}
        </div>

        <div className="flex-1 text-center sm:text-left space-y-2">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">@{displayUsername}</h2>
            {currentUser.role === 'admin' && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-purple-950 text-purple-200 border border-purple-400/40">
                Administrator
              </span>
            )}
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-zinc-300">
            <Calendar className="w-3.5 h-3.5 text-brand-pink" />
            <span>Member since {formatMemberSince(currentUser.createdAt)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="px-4 py-2 rounded-xl border border-white/15 hover:border-red-500/40 text-xs font-bold text-zinc-200 hover:text-red-300 bg-zinc-900 flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Contribution Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl glass-panel border border-white/10 text-center">
          <Layers className="w-5 h-5 text-brand-pink mx-auto mb-1" />
          <div className="text-2xl font-extrabold text-white tabular-nums">{stats.decksCreated}</div>
          <span className="text-xs text-zinc-300 font-semibold">Decks Created</span>
        </div>
        <div className="p-5 rounded-2xl glass-panel border border-white/10 text-center">
          <Sparkles className="w-5 h-5 text-purple-300 mx-auto mb-1" />
          <div className="text-2xl font-extrabold text-white tabular-nums">{stats.decksPublished}</div>
          <span className="text-xs text-zinc-300 font-semibold">Public Decks</span>
        </div>
        <div className="p-5 rounded-2xl glass-panel border border-white/10 text-center">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
          <div className="text-2xl font-extrabold text-white tabular-nums">{stats.approvedPrompts}</div>
          <span className="text-xs text-zinc-300 font-semibold">Approved Cards</span>
        </div>
        <div className="p-5 rounded-2xl glass-panel border border-white/10 text-center">
          <User className="w-5 h-5 text-amber-400 mx-auto mb-1" />
          <div className="text-2xl font-extrabold text-white tabular-nums">{stats.pendingPrompts}</div>
          <span className="text-xs text-zinc-300 font-semibold">Pending Cards</span>
        </div>
      </div>

      {/* Achievements */}
      <section className="p-6 rounded-3xl glass-panel border border-white/10">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Achievements</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {achievements.map((ach) => {
            const unlocked = !!ach.unlockedAt;
            return (
              <div
                key={ach.id}
                className={`p-4 rounded-2xl border transition-all ${
                  unlocked ? 'bg-amber-950/25 border-amber-400/40' : 'bg-white/[0.02] border-white/10 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{ach.title}</span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${unlocked ? 'bg-amber-500/20 text-amber-200' : 'bg-white/10 text-zinc-300'}`}>
                    {unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 mt-1">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Saved Favorite Cards */}
      <section className="p-6 rounded-3xl glass-panel border border-white/10">
        <div className="flex items-center gap-2 mb-4">
          <Heart className="w-4 h-4 text-rose-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Favorite Cards ({favorites.length})</h3>
        </div>
        {favorites.length === 0 ? (
          <p className="text-xs text-zinc-300">Tap the heart icon on any card during play to save it here.</p>
        ) : (
          <div className="space-y-2.5">
            {favorites.slice(0, 12).map((card) => (
              <div key={card.id} className="p-3.5 rounded-2xl bg-zinc-900/70 border border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-white truncate">{card.text}</p>
                  <span className="text-xs text-zinc-300 capitalize">{String(card.gameId || 'game')} · {String(card.category || '')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveFavorite(card)}
                  aria-label="Remove from favorites"
                  className="p-2 rounded-lg text-rose-300 hover:bg-rose-950/40 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Account Settings */}
      <div className="space-y-4">
        <div className="p-6 rounded-3xl glass-panel border border-white/10">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-brand-pink" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Change Password</h3>
            </div>
            {!isChangingPassword && (
              <button type="button" onClick={() => setIsChangingPassword(true)} className="text-xs font-semibold text-pink-300 hover:text-pink-200">
                Update
              </button>
            )}
          </div>

          {isChangingPassword && (
            <form onSubmit={handleChangePassword} className="space-y-3 pt-3">
              <input type="password" aria-label="Current password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} placeholder="Current password" className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white" required />
              <input type="password" aria-label="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 4 characters)" className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white" required />
              <input type="password" aria-label="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white" required />
              <div className="flex gap-2">
                <button type="button" onClick={() => setIsChangingPassword(false)} className="px-4 py-2 rounded-xl text-xs text-zinc-300 hover:text-white">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-brand-pink text-white font-bold text-xs shadow-neon-pink">Save New Password</button>
              </div>
            </form>
          )}
        </div>

        <div className="p-6 rounded-3xl glass-panel border border-red-500/25">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-400" />
              <h3 className="text-sm font-bold text-red-300 uppercase tracking-wider">Danger Zone</h3>
            </div>
            <button type="button" onClick={() => setIsDeleteModalOpen(true)} className="text-xs font-semibold text-red-300 hover:text-red-200">
              Delete Account
            </button>
          </div>
          <p className="text-xs text-zinc-300">
            Deleting your account permanently removes your username, profile, and owned private decks.
          </p>
        </div>
      </div>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete your account?"
        description="This action cannot be undone. Enter your password to confirm permanent deletion."
        maxWidthClass="max-w-sm"
        borderClass="border-red-500/40"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-3">
          <input
            type="password"
            aria-label="Password confirmation"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="Enter password to confirm"
            className="w-full bg-zinc-900 border border-red-500/40 rounded-xl px-3.5 py-2.5 text-sm text-white"
            required
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => setIsDeleteModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-zinc-200">Cancel</button>
            <button type="submit" className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs">Delete Forever</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
