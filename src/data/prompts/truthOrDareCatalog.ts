import { GameCategory, PlayMode, PromptItem } from '../../types/game';
import { ALL_DEFAULT_PROMPTS, ALL_ONLINE_PROMPTS } from './index';

/**
 * Central index documenting every source file contributing Truth or Dare prompts.
 * Individual source files stay separated so existing tests and IDs remain stable.
 */
export const TRUTH_OR_DARE_SOURCES = {
  inPerson: [
    'src/data/prompts/truthOrDare.ts',
    'src/data/prompts/unhinged.ts',
    'src/data/prompts/adultExpansion.ts',
    'src/data/prompts/megaExpansion800.ts',
    'src/data/prompts/masterExpansionV2.ts',
    'src/data/prompts/masterCollection.ts',
    'src/data/prompts/internetViralPrompts.ts',
    'src/data/prompts/editorialSpotlights.ts',
    'src/data/prompts/researchedPrompts.ts',
  ],
  online: [
    'src/data/prompts/online/onlineTruthOrDare.ts',
    'src/data/prompts/online/expansions/onlineTruthOrDareExpansion.ts',
    'src/data/prompts/online/onlinePoolExpansion.ts',
    'src/data/prompts/unhinged.ts',
    'src/data/prompts/editorialSpotlights.ts',
    'src/data/prompts/researchedPrompts.ts',
  ],
} as const;

export function getAllTruthOrDarePrompts(playMode: PlayMode = 'in-person'): PromptItem[] {
  return playMode === 'online'
    ? ALL_ONLINE_PROMPTS['truth-or-dare']
    : ALL_DEFAULT_PROMPTS['truth-or-dare'];
}

export function getTruthOrDareStats(playMode: PlayMode = 'in-person'): {
  total: number;
  truths: number;
  dares: number;
  byCategory: Record<GameCategory, { truths: number; dares: number; total: number }>;
} {
  const byCategory: Record<GameCategory, { truths: number; dares: number; total: number }> = {
    easy: { truths: 0, dares: 0, total: 0 },
    medium: { truths: 0, dares: 0, total: 0 },
    couples: { truths: 0, dares: 0, total: 0 },
    spicy: { truths: 0, dares: 0, total: 0 },
    extreme: { truths: 0, dares: 0, total: 0 },
  };
  let truths = 0;
  let dares = 0;
  for (const p of getAllTruthOrDarePrompts(playMode)) {
    byCategory[p.category].total += 1;
    if (p.type === 'dare') {
      dares += 1;
      byCategory[p.category].dares += 1;
    } else {
      truths += 1;
      byCategory[p.category].truths += 1;
    }
  }
  return { total: truths + dares, truths, dares, byCategory };
}
