import React, { useState } from 'react';
import { useGameSettings } from '../../context/GameSettingsContext';
import { Users, Plus, X, Edit2, Check } from 'lucide-react';
import { Modal } from './Modal';

interface PlayerSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  players: string[];
  onUpdatePlayers: (players: string[]) => void;
}

export const PlayerSetupModal: React.FC<PlayerSetupModalProps> = ({
  isOpen,
  onClose,
  players,
  onUpdatePlayers,
}) => {
  const { setSavedPlayers } = useGameSettings();
  const [newName, setNewName] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    if (players.some((p) => p.toLowerCase() === clean.toLowerCase())) return;

    const updated = [...players, clean];
    onUpdatePlayers(updated);
    setSavedPlayers(updated);
    setNewName('');
  };

  const handleRemove = (index: number) => {
    const updated = players.filter((_, i) => i !== index);
    onUpdatePlayers(updated);
    setSavedPlayers(updated);
  };

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setEditingValue(players[index]);
  };

  const saveEdit = (index: number) => {
    const clean = editingValue.trim();
    if (!clean) return;
    const updated = [...players];
    updated[index] = clean;
    onUpdatePlayers(updated);
    setSavedPlayers(updated);
    setEditingIndex(null);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Party Players" description="Players stay saved while you switch games during this session.">
      <div className="flex flex-col max-h-[65vh]">
        <div className="flex-1 overflow-y-auto py-2 space-y-2 pr-1">
          {players.length === 0 ? (
            <div className="text-center py-8 text-zinc-400 text-sm flex flex-col items-center gap-2">
              <Users className="w-6 h-6 text-zinc-500" />
              <span>No players added yet. Add names below to track turns and votes.</span>
            </div>
          ) : (
            players.map((player, idx) => (
              <div
                key={`${player}-${idx}`}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-900/70 border border-white/[0.08] hover:border-white/20 transition-all"
              >
                {editingIndex === idx ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      aria-label={`Edit name for ${player}`}
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(idx);
                      }}
                      className="bg-black/60 border border-brand-pink/60 rounded-lg px-2.5 py-1.5 text-sm text-white flex-1"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(idx)}
                      aria-label="Save player name"
                      className="p-1.5 text-emerald-400 hover:text-emerald-300"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-6 h-6 rounded-full bg-brand-violet/25 border border-brand-violet/40 text-xs font-bold text-violet-200 flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </div>
                      <span className="text-sm font-medium text-zinc-100 truncate">{player}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(idx)}
                        className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.06]"
                        aria-label={`Edit ${player}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(idx)}
                        className="p-1.5 text-zinc-400 hover:text-red-400 rounded-lg hover:bg-white/[0.06]"
                        aria-label={`Remove ${player}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAdd} className="pt-4 mt-2 border-t border-white/[0.08] flex gap-2">
          <input
            type="text"
            aria-label="New player name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Enter player name..."
            className="flex-1 bg-zinc-900 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-400"
            maxLength={24}
          />
          <button
            type="submit"
            className="px-4 py-2.5 bg-brand-pink hover:bg-pink-500 rounded-xl text-white font-bold text-sm flex items-center gap-1.5 shadow-neon-pink active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-semibold text-zinc-100 transition-all"
        >
          Done
        </button>
      </div>
    </Modal>
  );
};
