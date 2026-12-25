import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useGameSettings } from '../../context/GameSettingsContext';
import { PlayModeToggle } from '../common/PlayModeToggle';
import { BRAND_DISPLAY } from '../../config/site';
import {
  User,
  Layers,
  Shield,
  LogOut,
  Volume2,
  History,
  Play,
  Heart,
  Menu,
  X,
  Users,
} from 'lucide-react';
import { soundEffects } from '../../utils/audio';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string, param?: string) => void;
  onOpenAudio?: () => void;
  onOpenHistory?: () => void;
  onQuickPlay?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  onOpenAudio,
  onOpenHistory,
  onQuickPlay,
}) => {
  const { currentUser, isAuthenticated, isAdmin, openAuthModal, logout } = useAuth();
  const { playMode } = useGameSettings();
  const isOnline = playMode === 'online';
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleNav = (view: string, param?: string) => {
    setIsMobileMenuOpen(false);
    onNavigate(view, param);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full backdrop-blur-xl bg-[#050505]/85 border-b transition-colors duration-500 ${
        isOnline ? 'border-cyan-500/25 shadow-[0_4px_25px_-5px_rgba(6,182,212,0.15)]' : 'border-white/[0.06]'
      }`}
    >
      <div className="w-full px-4 sm:px-8 xl:px-12 h-20 flex items-center justify-between gap-3">
        {/* Brand / Logo + Mode toggle */}
        <div className="flex items-center gap-4 lg:gap-6 min-w-0 shrink-0 h-full">
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              handleNav('home');
            }}
            aria-label="JinxKiss Home"
            className="cursor-pointer group flex items-center justify-center gap-2 h-full shrink-0 whitespace-nowrap select-none"
          >
            <span
              className={`text-2xl sm:text-3xl font-extrabold tracking-wider uppercase leading-none transition-all duration-500 ${
                isOnline
                  ? 'bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(6,182,212,0.45)] group-hover:drop-shadow-[0_0_22px_rgba(59,130,246,0.65)]'
                  : 'text-brand-gradient drop-shadow-[0_0_12px_rgba(255,77,166,0.35)] group-hover:drop-shadow-[0_0_20px_rgba(168,85,247,0.55)]'
              }`}
            >
              {BRAND_DISPLAY}
            </span>
            <Heart
              aria-hidden="true"
              className={`w-4 h-4 sm:w-5 sm:h-5 transition-all duration-500 group-hover:scale-125 shrink-0 animate-pulse ${
                isOnline
                  ? 'text-cyan-400 fill-cyan-400 drop-shadow-[0_0_14px_rgba(6,182,212,0.9)]'
                  : 'text-brand-pink fill-brand-pink drop-shadow-[0_0_14px_rgba(255,77,166,0.9)]'
              }`}
            />
          </button>

          <div className="hidden lg:flex items-center shrink-0">
            <PlayModeToggle />
          </div>
        </div>

        {/* Desktop Navigation (collapses below lg / 1024px so tablet never wraps) */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1.5 xl:gap-2 shrink-0">
          {onQuickPlay && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onQuickPlay();
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs xl:text-sm font-bold text-white whitespace-nowrap transition-all active:scale-95 ${
                isOnline
                  ? 'bg-cyan-600 hover:bg-cyan-500 shadow-neon-cyan'
                  : 'bg-brand-pink hover:bg-pink-500 shadow-neon-pink'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Quick Play</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              handleNav('multiplayer');
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs xl:text-sm font-semibold whitespace-nowrap transition-all ${
              currentView === 'multiplayer'
                ? isOnline
                  ? 'bg-blue-950/70 text-cyan-200 border border-cyan-400/50'
                  : 'bg-purple-950/70 text-purple-200 border border-purple-500/50'
                : 'text-zinc-200 hover:text-white hover:bg-white/[0.06] border border-transparent'
            }`}
          >
            <Users className="w-4 h-4 text-zinc-300" />
            <span>Rooms</span>
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                handleNav('my-decks');
              }}
              aria-label="My Decks"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs xl:text-sm font-semibold whitespace-nowrap transition-all ${
                currentView === 'my-decks'
                  ? 'bg-white/10 text-white border border-white/20'
                  : 'text-zinc-200 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              <Layers className={`w-4 h-4 ${isOnline ? 'text-cyan-400' : 'text-brand-pink'}`} />
              <span className="hidden xl:inline">My Decks</span>
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                handleNav('admin');
              }}
              aria-label="Admin Dashboard"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs xl:text-sm font-semibold whitespace-nowrap transition-all ${
                currentView === 'admin'
                  ? 'bg-purple-950/80 text-purple-200 border border-purple-400/50'
                  : 'text-purple-200 hover:bg-purple-950/50 border border-purple-500/25'
              }`}
            >
              <Shield className="w-4 h-4 text-purple-300" />
              <span className="hidden xl:inline">Admin</span>
            </button>
          )}

          {onOpenHistory && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onOpenHistory();
              }}
              title="Game History & Saved Sessions"
              aria-label="Game History"
              className="p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.08] border border-transparent transition-all active:scale-95"
            >
              <History className={`w-4 h-4 ${isOnline ? 'text-cyan-400' : 'text-purple-300'}`} />
            </button>
          )}

          {onOpenAudio && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onOpenAudio();
              }}
              title="Audio & Ambient Music"
              aria-label="Audio Settings"
              className="p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.08] border border-transparent transition-all active:scale-95"
            >
              <Volume2 className={`w-4 h-4 ${isOnline ? 'text-cyan-400' : 'text-pink-300'}`} />
            </button>
          )}

          {isAuthenticated && currentUser ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleNav('profile')}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-white/15 bg-zinc-900/80 text-zinc-100 hover:border-white/30 text-xs font-semibold whitespace-nowrap transition-all"
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white ${
                    isOnline ? 'bg-cyan-600' : 'bg-brand-pink'
                  }`}
                >
                  {currentUser.username.substring(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[90px] truncate">{currentUser.username}</span>
              </button>

              <button
                type="button"
                onClick={logout}
                aria-label="Log out"
                title="Log out"
                className="p-2 rounded-lg text-zinc-300 hover:text-red-400 hover:bg-white/[0.06] transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 hover:border-white/30 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-100 text-xs xl:text-sm font-semibold whitespace-nowrap transition-all active:scale-95"
            >
              <User className={`w-4 h-4 ${isOnline ? 'text-cyan-400' : 'text-brand-pink'}`} />
              <span>Sign In</span>
            </button>
          )}
        </nav>

        {/* Mobile / Tablet Header Actions (< lg) */}
        <div className="lg:hidden flex items-center gap-2 shrink-0">
          <PlayModeToggle compact />

          {onOpenAudio && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onOpenAudio();
              }}
              aria-label="Audio Settings"
              className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-200 hover:text-white bg-white/[0.05] border border-white/10 active:scale-95 transition-all"
            >
              <Volume2 className={`w-4 h-4 ${isOnline ? 'text-cyan-400' : 'text-pink-300'}`} />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setIsMobileMenuOpen(!isMobileMenuOpen);
            }}
            aria-label="Toggle navigation menu"
            aria-expanded={isMobileMenuOpen}
            className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-100 bg-zinc-900 border border-white/15 active:scale-95 transition-all"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5 text-pink-400" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden w-full border-t border-white/[0.08] bg-[#09090d]/95 backdrop-blur-2xl px-4 py-4 flex flex-col gap-2.5 animate-fade-in shadow-2xl">
          {onQuickPlay && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setIsMobileMenuOpen(false);
                onQuickPlay();
              }}
              className={`w-full py-3 px-4 rounded-2xl flex items-center justify-between text-sm font-extrabold text-white active:scale-[0.98] transition-all ${
                isOnline ? 'bg-cyan-600' : 'bg-brand-pink'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Play className="w-4 h-4 fill-white" />
                <span>Quick Play</span>
              </div>
              <span className="text-xs opacity-90 uppercase tracking-wider font-bold">Instant</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNav('multiplayer')}
            className="w-full py-3 px-4 rounded-xl flex items-center justify-between text-sm font-bold border bg-white/[0.04] text-zinc-100 border-white/10"
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-purple-300" />
              <span>Multiplayer Rooms</span>
            </div>
            <span className="text-xs text-zinc-300">→</span>
          </button>

          {onOpenHistory && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setIsMobileMenuOpen(false);
                onOpenHistory();
              }}
              className="w-full py-3 px-4 rounded-xl flex items-center justify-between text-sm font-bold bg-white/[0.04] text-zinc-100 border border-white/10"
            >
              <div className="flex items-center gap-2.5">
                <History className={`w-4 h-4 ${isOnline ? 'text-cyan-400' : 'text-purple-300'}`} />
                <span>Saved Sessions &amp; History</span>
              </div>
              <span className="text-xs text-zinc-300">→</span>
            </button>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => handleNav('my-decks')}
              className="w-full py-3 px-4 rounded-xl flex items-center justify-between text-sm font-bold border bg-white/[0.04] text-zinc-100 border-white/10"
            >
              <div className="flex items-center gap-2.5">
                <Layers className={`w-4 h-4 ${isOnline ? 'text-cyan-400' : 'text-brand-pink'}`} />
                <span>My Custom Decks</span>
              </div>
              <span className="text-xs text-zinc-300">→</span>
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="w-full py-3 px-4 rounded-xl flex items-center justify-between text-sm font-bold bg-purple-950/50 text-purple-200 border border-purple-500/40"
            >
              <div className="flex items-center gap-2.5">
                <Shield className="w-4 h-4 text-purple-300" />
                <span>Admin Dashboard</span>
              </div>
              <span className="text-xs text-purple-200">→</span>
            </button>
          )}

          <div className="pt-2 mt-1 border-t border-white/[0.08] flex items-center justify-between gap-2">
            {isAuthenticated && currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('profile')}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs font-semibold text-white"
                >
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white ${isOnline ? 'bg-cyan-600' : 'bg-brand-pink'}`}>
                    {currentUser.username.substring(0, 1).toUpperCase()}
                  </span>
                  <span>{currentUser.username}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    logout();
                  }}
                  className="px-3 py-2 rounded-xl text-red-300 text-xs font-semibold hover:bg-red-950/40 flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  openAuthModal('login');
                }}
                className="w-full py-3 px-4 rounded-xl text-center text-xs font-bold uppercase tracking-wider border bg-white/[0.06] border-white/20 text-white"
              >
                Sign In / Create Account
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
