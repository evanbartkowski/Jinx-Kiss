import React, { createContext, useContext, useState, useEffect } from 'react';
import { GameCategory, PlayMode } from '../types/game';
import { normalizeCategory } from '../utils/contentPolicy';

const CATEGORY_STORAGE_KEY = 'jinxkiss_selected_category_v1';
const PLAY_MODE_STORAGE_KEY = 'jinxkiss_selected_play_mode_v1';
const PLAYERS_STORAGE_KEY = 'jinxkiss_saved_players_v1';
const AGE_CONFIRMATION_KEY = 'jinxkiss_age_confirmed_v1';
const NON_ALCOHOLIC_KEY = 'jinxkiss_non_alcoholic_v1';

interface GameSettingsContextType {
  selectedCategory: GameCategory;
  setSelectedCategory: (category: GameCategory) => void;
  playMode: PlayMode;
  setPlayMode: (mode: PlayMode) => void;
  savedPlayers: string[];
  setSavedPlayers: (players: string[]) => void;
  addSavedPlayer: (name: string) => void;
  removeSavedPlayer: (name: string) => void;
  isAgeConfirmed: boolean;
  confirmAge: () => void;
  isNonAlcoholic: boolean;
  setIsNonAlcoholic: (val: boolean) => void;
}

const GameSettingsContext = createContext<GameSettingsContextType | undefined>(undefined);

export const GameSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedCategory, setSelectedCategoryState] = useState<GameCategory>('medium');
  const [playMode, setPlayModeState] = useState<PlayMode>('in-person');
  const [savedPlayers, setSavedPlayersState] = useState<string[]>([]);
  const [isAgeConfirmed, setIsAgeConfirmed] = useState<boolean>(false);
  const [isNonAlcoholic, setIsNonAlcoholicState] = useState<boolean>(false);

  useEffect(() => {
    // Restore selected category (maps removed legacy IDs like kids/18+/unhinged)
    const storedCat = localStorage.getItem(CATEGORY_STORAGE_KEY);
    if (storedCat) {
      setSelectedCategoryState(normalizeCategory(storedCat));
    }

    // Restore selected play mode (defaults to in-person)
    const storedPlayMode = localStorage.getItem(PLAY_MODE_STORAGE_KEY) as PlayMode | null;
    if (storedPlayMode === 'online' || storedPlayMode === 'in-person') {
      setPlayModeState(storedPlayMode);
    }

    // Restore players saved for the active session
    try {
      const storedPlayers = sessionStorage.getItem(PLAYERS_STORAGE_KEY);
      if (storedPlayers) {
        const parsed = JSON.parse(storedPlayers);
        if (Array.isArray(parsed)) setSavedPlayersState(parsed);
      }
      localStorage.removeItem(PLAYERS_STORAGE_KEY);
    } catch {
      // Ignore
    }

    // Restore age confirmation
    const storedAge = localStorage.getItem(AGE_CONFIRMATION_KEY);
    if (storedAge === 'true') {
      setIsAgeConfirmed(true);
    }

    // Restore non-alcoholic
    const storedNA = localStorage.getItem(NON_ALCOHOLIC_KEY);
    if (storedNA === 'true') {
      setIsNonAlcoholicState(true);
    }
  }, []);

  const setSelectedCategory = (category: GameCategory) => {
    const normalized = normalizeCategory(category);
    setSelectedCategoryState(normalized);
    localStorage.setItem(CATEGORY_STORAGE_KEY, normalized);
  };

  const setPlayMode = (mode: PlayMode) => {
    setPlayModeState(mode);
    localStorage.setItem(PLAY_MODE_STORAGE_KEY, mode);
  };

  const setSavedPlayers = (players: string[]) => {
    setSavedPlayersState(players);
    try {
      sessionStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(players));
    } catch {
      // Ignore
    }
  };

  const addSavedPlayer = (name: string) => {
    const clean = name.trim();
    if (!clean || savedPlayers.includes(clean)) return;
    const updated = [...savedPlayers, clean];
    setSavedPlayers(updated);
  };

  const removeSavedPlayer = (name: string) => {
    const updated = savedPlayers.filter(p => p !== name);
    setSavedPlayers(updated);
  };

  const confirmAge = () => {
    setIsAgeConfirmed(true);
    localStorage.setItem(AGE_CONFIRMATION_KEY, 'true');
  };

  const setIsNonAlcoholic = (val: boolean) => {
    setIsNonAlcoholicState(val);
    localStorage.setItem(NON_ALCOHOLIC_KEY, val ? 'true' : 'false');
  };

  return (
    <GameSettingsContext.Provider
      value={{
        selectedCategory,
        setSelectedCategory,
        playMode,
        setPlayMode,
        savedPlayers,
        setSavedPlayers,
        addSavedPlayer,
        removeSavedPlayer,
        isAgeConfirmed,
        confirmAge,
        isNonAlcoholic,
        setIsNonAlcoholic,
      }}
    >
      {children}
    </GameSettingsContext.Provider>
  );
};

export const useGameSettings = () => {
  const context = useContext(GameSettingsContext);
  if (!context) throw new Error('useGameSettings must be used within GameSettingsProvider');
  return context;
};

