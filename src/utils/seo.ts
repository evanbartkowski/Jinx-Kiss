import { GameId } from '../types/game';
import { GAMES_CONFIG } from '../data/gamesConfig';
import { AppView } from '../App';
import { SITE_URL, BRAND_NAME } from '../config/site';

export function updatePageSEO(view: AppView, gameId?: GameId) {
  let title = `${BRAND_NAME} - Ultimate Online Party Card Games | Truth or Dare, Never Have I Ever & More`;
  let description = `Play ${BRAND_NAME}: 12 free online and in-person party card games with friends. Truth or Dare, Never Have I Ever, Would You Rather, Point and Drink, and live multiplayer rooms.`;
  let path = '';
  let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  if (view === 'game' && gameId && GAMES_CONFIG[gameId]) {
    const game = GAMES_CONFIG[gameId];
    title = `${game.title} - ${BRAND_NAME} Party Game | Play Online & In-Person`;
    description = `${game.description} Play ${game.title} online or in person across Easy (kid friendly), Medium, Couples, Spicy (18+), and Extreme difficulties.`;
    path = `game/${gameId}`;
  } else if (view === 'multiplayer') {
    title = `Party Rooms - Realtime Multiplayer Party Games | ${BRAND_NAME}`;
    description = `Join or host a realtime multiplayer party room on ${BRAND_NAME}. Play party card games across phones, Discord, Zoom, or FaceTime with a 5-character room code.`;
    path = 'rooms';
  } else if (view === 'party-setup' || view === 'party-game') {
    title = `Party Mode - Multi-Game Party Engine | ${BRAND_NAME}`;
    description = 'Customize player names, turn timers, progressive ramping, and game categories for an unforgettable group game night.';
    path = 'party';
  } else if (view === 'create-deck') {
    title = `Create Custom Deck | ${BRAND_NAME}`;
    description = `Build and share custom party card decks with inside jokes, truths, dares, and dilemmas on ${BRAND_NAME}.`;
    path = 'create-deck';
  } else if (view === 'my-decks' || view === 'edit-deck') {
    title = `Custom Decks & Community Cards | ${BRAND_NAME}`;
    description = `Browse, edit, and play custom party card decks on ${BRAND_NAME}.`;
    path = 'my-decks';
  } else if (view === 'profile') {
    title = `Player Profile & Stats | ${BRAND_NAME}`;
    description = `View your ${BRAND_NAME} achievements, favorites, decks, and saved sessions.`;
    path = 'profile';
    robots = 'noindex, nofollow';
  } else if (view === 'admin') {
    title = `Admin Dashboard | ${BRAND_NAME}`;
    description = 'Administration console.';
    path = 'admin';
    robots = 'noindex, nofollow';
  }

  const canonicalUrl = path ? `${SITE_URL}/${path}` : `${SITE_URL}/`;
  document.title = title;

  const setMeta = (selector: string, attr: string, value: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  };

  setMeta('meta[name="description"]', 'content', description);
  setMeta('meta[name="robots"]', 'content', robots);
  setMeta('meta[property="og:title"]', 'content', title);
  setMeta('meta[property="og:description"]', 'content', description);
  setMeta('meta[property="og:url"]', 'content', canonicalUrl);
  setMeta('link[rel="canonical"]', 'href', canonicalUrl);
}
