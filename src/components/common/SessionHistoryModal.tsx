import React, { useState, useEffect } from 'react';
import { sessionService, GameSession } from '../../services/sessionService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { soundEffects } from '../../utils/audio';
import { Modal } from './Modal';
import {
  History,
  Play,
  RotateCcw,
  Trash2,
  Edit2,
  Archive,
  Check,
  Calendar,
  Users,
  Flame,
} from 'lucide-react';

interface SessionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResumeSession: (session: GameSession) => void;
}

export const SessionHistoryModal: React.FC<SessionHistoryModalProps> = ({
  isOpen,
  onClose,
  onResumeSession,
}) => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadSessions = async () => {
    setIsLoading(true);
    try {
      const data = await sessionService.getAllSessions(currentUser?.uid);
      setSessions(data);
    } catch {
      showToast('Failed to load session history', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      void loadSessions();
    }
  }, [isOpen, currentUser?.uid]);

  const handleStartRename = (s: GameSession) => {
    setEditingId(s.id);
    setEditName(s.name);
  };

  const handleSaveRename = async (id: string) => {
    if (!editName.trim()) return;
    soundEffects.playClick();
    await sessionService.renameSession(id, editName.trim());
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, name: editName.trim() } : s)));
    setEditingId(null);
    showToast('Session renamed', 'success');
  };

  const handleToggleArchive = async (id: string) => {
    soundEffects.playClick();
    await sessionService.toggleArchiveSession(id);
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, isArchived: !s.isArchived } : s)));
    showToast('Session status updated', 'info');
  };

  const handleDelete = async (id: string) => {
    soundEffects.playClick();
    await sessionService.deleteSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    showToast('Session deleted', 'info');
  };

  const handleResetCardHistory = () => {
    soundEffects.playClick();
    sessionService.resetCardHistory();
    showToast('Deck card history cleared. All cards are fresh!', 'success');
  };

  const handleResume = (s: GameSession) => {
    soundEffects.playSuccess();
    onResumeSession(s);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Session History & Saved Games"
      description="Pick up where you left off without repeating cards."
      maxWidthClass="max-w-2xl"
      borderClass="border-brand-pink/40"
    >
      <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1 py-1">
        {isLoading ? (
          <div className="text-center py-12 text-zinc-300 text-xs">Loading session history…</div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-12 text-zinc-300 text-xs">
            <History className="w-8 h-8 mx-auto mb-2 opacity-50 text-brand-pink" />
            <p className="font-bold text-white text-sm mb-1">No saved sessions yet</p>
            <p>Your game sessions auto-save here as you play.</p>
          </div>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              className={`p-4 rounded-2xl border transition-all ${
                s.isArchived
                  ? 'bg-white/[0.02] border-white/5 opacity-65'
                  : 'bg-white/[0.04] border-white/10 hover:border-brand-pink/40'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  {editingId === s.id ? (
                    <div className="flex items-center gap-2 mb-1">
                      <input
                        type="text"
                        aria-label="Rename session"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSaveRename(s.id);
                        }}
                        className="bg-black/60 border border-brand-pink/60 rounded-xl px-3 py-1 text-xs text-white"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveRename(s.id)}
                        aria-label="Save session name"
                        className="p-1.5 rounded-lg bg-brand-pink text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-white truncate">{s.name}</span>
                      <button
                        type="button"
                        onClick={() => handleStartRename(s)}
                        className="text-zinc-400 hover:text-white p-1 rounded"
                        aria-label={`Rename ${s.name}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-3 text-xs text-zinc-300 flex-wrap">
                    <span className="flex items-center gap-1 font-semibold text-pink-300">
                      <Flame className="w-3.5 h-3.5" />
                      {s.gameId} ({s.category})
                    </span>
                    <span className="flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3" />
                      Round {s.currentRound}
                    </span>
                    {s.players.length > 0 && (
                      <span className="flex items-center gap-1 tabular-nums">
                        <Users className="w-3 h-3" />
                        {s.players.length} Players
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleResume(s)}
                    className="px-4 py-2 rounded-xl bg-brand-pink hover:bg-pink-500 text-white font-bold text-xs shadow-neon-pink flex items-center gap-1.5 transition-all active:scale-95"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Resume</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleArchive(s.id)}
                    className="p-2 rounded-xl border border-white/15 hover:border-white/30 text-zinc-300 hover:text-white transition-colors"
                    aria-label={s.isArchived ? `Unarchive ${s.name}` : `Archive ${s.name}`}
                  >
                    <Archive className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(s.id)}
                    className="p-2 rounded-xl border border-white/15 hover:border-rose-500/40 text-zinc-300 hover:text-rose-400 transition-colors"
                    aria-label={`Delete ${s.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="pt-4 mt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <span className="text-zinc-300">
          Seen cards are tracked so prompts do not repeat until exhausted.
        </span>

        <button
          type="button"
          onClick={handleResetCardHistory}
          className="px-3.5 py-2 rounded-xl border border-white/15 hover:border-amber-500/50 text-zinc-200 hover:text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Deck Progress</span>
        </button>
      </div>
    </Modal>
  );
};
