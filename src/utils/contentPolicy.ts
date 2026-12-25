import { GameCategory, PartyModeConfig } from '../types/game';

/** Map removed legacy category IDs ('kids', '18+', 'unhinged') to the 5 active difficulties. */
export function normalizeCategory(category: string | undefined): GameCategory {
  switch (category) {
    case 'kids':
    case 'easy':
      return 'easy';
    case 'medium':
      return 'medium';
    case 'couples':
      return 'couples';
    case '18+':
    case 'spicy':
      return 'spicy';
    case 'unhinged':
    case 'extreme':
      return 'extreme';
    default:
      return 'medium';
  }
}

export function requiresAdultConfirmation(category: GameCategory): boolean {
  const normalized = normalizeCategory(category);
  return normalized === 'spicy' || normalized === 'extreme';
}

export function partyRequiresAdultConfirmation(config: PartyModeConfig): boolean {
  if (config.contentBoundary === 'kids-only' || config.contentBoundary === 'clean') return false;
  return config.contentBoundary === 'adults-only' || !!config.enableProgressiveDifficulty || config.categories.some(requiresAdultConfirmation);
}
