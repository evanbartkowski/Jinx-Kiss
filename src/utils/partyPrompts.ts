import { GameCategory, GameId, PartyModeConfig, PromptItem } from '../types/game';
import { getPromptsForGame } from '../data/prompts';
import { normalizeCategory, requiresAdultConfirmation } from './contentPolicy';

export function getPartyCategories(config: PartyModeConfig, preferred?: GameCategory): GameCategory[] {
  if (config.contentBoundary === 'kids-only') return ['easy'];
  if (config.contentBoundary === 'adults-only') return ['spicy', 'extreme'];
  const selected = (preferred ? [preferred] : config.categories).map(normalizeCategory);
  const allowed = config.contentBoundary === 'clean' ? selected.filter(c => !requiresAdultConfirmation(c)) : selected;
  const unique = [...new Set(allowed)];
  return unique.length ? unique : [config.contentBoundary === 'clean' ? 'easy' : 'medium'];
}

export function getPartyProgressionLadder(config: PartyModeConfig): GameCategory[] | undefined {
  if (config.contentBoundary === 'kids-only') return ['easy'];
  if (config.contentBoundary === 'adults-only') return ['spicy', 'extreme'];
  if (config.contentBoundary === 'clean') return ['easy', 'medium', 'couples'];
  return undefined;
}

/** Empty categories stay empty instead of falling back to an unfiltered game. */
export function getPartyPromptPool(gameId: GameId, config: PartyModeConfig, preferred?: GameCategory): PromptItem[] {
  return getPartyCategories(config, preferred).flatMap(category => getPromptsForGame(gameId, category, config.playMode || 'in-person'));
}
