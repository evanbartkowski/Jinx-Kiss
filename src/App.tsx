import React, { useState, useEffect, Suspense, lazy } from 'react';
import { GameId, PartyModeConfig } from './types/game';
import { CustomDeck } from './types/deck';
import { GAMES_CONFIG } from './data/gamesConfig';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GameSettingsProvider, useGameSettings } from './context/GameSettingsContext';
import { AmbientBackground } from './components/layout/AmbientBackground';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { AuthModal } from './components/auth/AuthModal';
import { AudioSettingsModal } from './components/common/AudioSettingsModal';
import { SessionHistoryModal } from './components/common/SessionHistoryModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { GameSession } from './services/sessionService';
import { adminService } from './services/adminService';
import { deckService } from './services/deckService';
import { updatePageSEO } from './utils/seo';

// Lazy-loaded pages for fast initial load and smaller chunks
const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const GamePage = lazy(() => import('./pages/GamePage').then((m) => ({ default: m.GamePage })));
const PartyModeSetupPage = lazy(() => import('./pages/PartyModeSetupPage').then((m) => ({ default: m.PartyModeSetupPage })));
const PartyModeGame = lazy(() => import('./components/party/PartyModeGame').then((m) => ({ default: m.PartyModeGame })));
const MultiplayerRoomPage = lazy(() => import('./pages/MultiplayerRoomPage').then((m) => ({ default: m.MultiplayerRoomPage })));
const MyDecksPage = lazy(() => import('./pages/MyDecksPage').then((m) => ({ default: m.MyDecksPage })));
const CreateDeckPage = lazy(() => import('./pages/CreateDeckPage').then((m) => ({ default: m.CreateDeckPage })));
const EditDeckPage = lazy(() => import('./pages/EditDeckPage').then((m) => ({ default: m.EditDeckPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));

export type AppView =
  | 'home'
  | 'game'
  | 'party-setup'
  | 'party-game'
  | 'multiplayer'
  | 'my-decks'
  | 'create-deck'
  | 'edit-deck'
  | 'profile'
  | 'admin';

const ViewFallback = () => (
  <div role="status" className="w-full py-24 flex flex-col items-center justify-center gap-3 text-zinc-300">
    <div className="w-8 h-8 rounded-full border-2 border-brand-pink border-t-transparent animate-spin" />
    <span className="text-xs font-semibold">Loading…</span>
  </div>
);

function AppContent() {
  const { isAdmin, currentUser } = useAuth();
  const { savedPlayers, playMode } = useGameSettings();

  // Admins keep live updates; guests fetch overrides once to cut Firestore listener cost
  useEffect(() => {
    if (isAdmin) return adminService.watchOfficialPrompts();
    void adminService.loadOfficialPromptsOnce();
  }, [isAdmin]);

  const [currentView, setCurrentView] = useState<AppView>('home');
  const [selectedGameId, setSelectedGameId] = useState<GameId>('truth-or-dare');
  const [activeCustomDeck, setActiveCustomDeck] = useState<CustomDeck | null>(null);
  const [editingDeck, setEditingDeck] = useState<CustomDeck | null>(null);
  const [activePartyConfig, setActivePartyConfig] = useState<PartyModeConfig | null>(null);
  const [activeRoomCode, setActiveRoomCode] = useState<string>('');
  const [isAudioModalOpen, setIsAudioModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Sync with browser URL hash / history and direct paths for SEO
  useEffect(() => {
    const handleRoute = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      const path = window.location.pathname.replace(/^\//, '');
      const route = hash || path;

      if (route.startsWith('game/')) {
        const id = route.replace('game/', '') as GameId;
        if (GAMES_CONFIG[id]) {
          setSelectedGameId(id);
          setActiveCustomDeck(null);
          setCurrentView('game');
        } else {
          setCurrentView('home');
        }
      } else if (route.startsWith('deck/')) {
        const token = route.replace('deck/', '');
        if (token) {
          void deckService.getDeckByIdOrToken(token, currentUser?.uid)
            .then((deck) => {
              if (deck) {
                setSelectedGameId(deck.gameId);
                setActiveCustomDeck(deck);
                setCurrentView('game');
              } else {
                setCurrentView('home');
              }
            })
            .catch(() => setCurrentView('home'));
        }
      } else if (route.startsWith('room/')) {
        const code = route.replace('room/', '').split(/[/?#]/)[0].toUpperCase();
        setActiveRoomCode(code);
        setCurrentView('multiplayer');
      } else if (route === 'multiplayer' || route === 'rooms') {
        setActiveRoomCode('');
        setCurrentView('multiplayer');
      } else if (route === 'party' || route === 'party-setup') {
        setCurrentView('party-setup');
      } else if (route === 'my-decks') {
        setCurrentView(currentUser ? 'my-decks' : 'home');
      } else if (route === 'create-deck') {
        setCurrentView(currentUser ? 'create-deck' : 'home');
      } else if (route === 'edit-deck') {
        setCurrentView((prev) => (currentUser && prev === 'edit-deck' ? 'edit-deck' : currentUser ? 'my-decks' : 'home'));
      } else if (route === 'profile') {
        setCurrentView('profile');
      } else if (route === 'admin') {
        setCurrentView('admin');
      } else {
        setCurrentView('home');
      }
    };

    window.addEventListener('hashchange', handleRoute);
    window.addEventListener('popstate', handleRoute);
    handleRoute();
    return () => {
      window.removeEventListener('hashchange', handleRoute);
      window.removeEventListener('popstate', handleRoute);
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    if (!currentUser && (currentView === 'my-decks' || currentView === 'create-deck' || currentView === 'edit-deck')) {
      setCurrentView('home');
      if (window.location.hash.startsWith('#/my-decks') || window.location.hash.startsWith('#/create-deck') || window.location.hash.startsWith('#/edit-deck')) {
        window.history.pushState(null, '', '/');
      }
    }
  }, [currentUser, currentView]);

  useEffect(() => {
    const onPreloadError = () => {
      try {
        const key = 'jinxkiss_chunk_reload_once';
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        // Ignore storage errors
      }
    };
    window.addEventListener('vite:preloadError', onPreloadError);
    return () => window.removeEventListener('vite:preloadError', onPreloadError);
  }, []);

  useEffect(() => {
    updatePageSEO(currentView, selectedGameId);
  }, [currentView, selectedGameId]);

  const scrollTop = () => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateTo = (view: AppView, param?: string) => {
    setCurrentView(view);
    if (view === 'home') {
      // Clear pathname as well as hash so clean-URL visitors aren't trapped on /game/...
      if (window.location.pathname !== '/' || window.location.hash) {
        window.history.pushState(null, '', '/');
      }
    } else if (view === 'game') {
      window.location.hash = `#/game/${param || selectedGameId}`;
    } else if (view === 'multiplayer') {
      window.location.hash = param ? `#/room/${param}` : '#/rooms';
    } else if (view === 'party-setup') {
      window.location.hash = '#/party';
    } else {
      window.location.hash = `#/${view}`;
    }
    scrollTop();
  };

  const handleSelectGame = (gameId: GameId) => {
    setSelectedGameId(gameId);
    setActiveCustomDeck(null);
    navigateTo('game', gameId);
  };

  const handlePlayDeck = (deck: CustomDeck) => {
    setSelectedGameId(deck.gameId);
    setActiveCustomDeck(deck);
    setCurrentView('game');
    window.location.hash = `#/deck/${deck.shareToken || deck.id}`;
    scrollTop();
  };

  const handleEditDeck = (deck: CustomDeck) => {
    setEditingDeck(deck);
    navigateTo('edit-deck');
  };

  const handleStartPartyMode = (config: PartyModeConfig) => {
    setActivePartyConfig(config);
    setCurrentView('party-game');
    scrollTop();
  };

  const handleQuickPlay = () => {
    const quickConfig: PartyModeConfig = {
      playMode,
      playerNames: savedPlayers.length > 0 ? savedPlayers : [],
      selectedGames: Object.keys(GAMES_CONFIG) as GameId[],
      categories: ['easy', 'medium'],
      roundCount: 15,
      enableChaosWheel: true,
      enableMysteryCards: true,
      enableSpecialCards: true,
      enableScoring: savedPlayers.length > 0,
      timerSeconds: 30,
      contentBoundary: 'clean',
    };
    handleStartPartyMode(quickConfig);
  };

  const handleResumeSession = (session: GameSession) => {
    if (session.mode === 'party' && session.partyConfig) {
      setActivePartyConfig(session.partyConfig);
      setCurrentView('party-game');
      scrollTop();
    } else {
      setSelectedGameId(session.gameId);
      setActiveCustomDeck(null);
      navigateTo('game', session.gameId);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050505] text-[#f3f4f6] relative isolate w-full max-w-full overflow-x-hidden">
      <AmbientBackground />
      <Header
        currentView={currentView}
        onNavigate={(v) => navigateTo(v as AppView)}
        onOpenAudio={() => setIsAudioModalOpen(true)}
        onOpenHistory={() => setIsHistoryModalOpen(true)}
      />

      <main className="flex-1 flex flex-col">
        <ErrorBoundary onReset={() => navigateTo('home')}>
          <Suspense fallback={<ViewFallback />}>
          {currentView === 'home' && (
            <HomePage
              onSelectGame={handleSelectGame}
              onPlayDeck={handlePlayDeck}
              onStartPartyMode={() => navigateTo('party-setup')}
              onOpenMultiplayer={() => navigateTo('multiplayer')}
              onQuickPlay={handleQuickPlay}
              onResumeSession={handleResumeSession}
              onOpenHistory={() => setIsHistoryModalOpen(true)}
            />
          )}

          {currentView === 'party-setup' && (
            <PartyModeSetupPage
              onStartParty={handleStartPartyMode}
              onCancel={() => navigateTo('home')}
            />
          )}

          {currentView === 'party-game' && activePartyConfig && (
            <PartyModeGame
              config={activePartyConfig}
              onExit={() => navigateTo('home')}
            />
          )}

          {currentView === 'multiplayer' && (
            <MultiplayerRoomPage
              initialRoomCode={activeRoomCode}
              onExit={() => navigateTo('home')}
            />
          )}

          {currentView === 'game' && (
            <GamePage
              gameId={selectedGameId}
              customDeck={activeCustomDeck}
              onExit={() => navigateTo('home')}
            />
          )}

          {currentView === 'my-decks' && currentUser && (
            <MyDecksPage
              onCreateNew={() => navigateTo('create-deck')}
              onEditDeck={handleEditDeck}
              onPlayDeck={handlePlayDeck}
            />
          )}

          {currentView === 'create-deck' && currentUser && (
            <CreateDeckPage
              onDeckCreated={(deck) => {
                setActiveCustomDeck(deck);
                navigateTo('my-decks');
              }}
              onCancel={() => navigateTo('my-decks')}
            />
          )}

          {currentView === 'edit-deck' && editingDeck && currentUser && (
            <EditDeckPage
              deck={editingDeck}
              onDeckUpdated={() => navigateTo('my-decks')}
              onCancel={() => navigateTo('my-decks')}
            />
          )}

          {currentView === 'profile' && (
            <ProfilePage onNavigate={(v) => navigateTo(v as AppView)} />
          )}

          {currentView === 'admin' && (
            <AdminDashboardPage onNavigate={(v) => navigateTo(v as AppView)} />
          )}
          </Suspense>
        </ErrorBoundary>
      </main>

      <AuthModal />

      <AudioSettingsModal
        isOpen={isAudioModalOpen}
        onClose={() => setIsAudioModalOpen(false)}
      />

      <SessionHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        onResumeSession={(session) => {
          setIsHistoryModalOpen(false);
          handleResumeSession(session);
        }}
      />

      <Footer />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <GameSettingsProvider>
          <AppContent />
        </GameSettingsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
