import { PlayMode } from '../types/game';

interface FormatPromptOptions {
  players?: string[];
  activePlayer?: string | null;
  playMode?: PlayMode;
  seed?: string;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Display-time formatter for prompt text:
 * - Injects `{target}` / `{other}` template slots with real player names when available.
 * - Replaces physical seating phrases ("person to your left/right/across from you") with
 *   named players when `players.length >= 2`, or "a willing player" in online mode.
 * Never mutates the underlying prompt record so catalog IDs, voting, and editing stay intact.
 */
export function formatPromptText(text: string, options: FormatPromptOptions = {}): string {
  if (!text) return '';
  const { players = [], activePlayer = null, playMode = 'in-person', seed = text } = options;
  const others = players.filter((p) => p.trim() && p !== activePlayer);
  const baseIdx = others.length > 0 ? hashSeed(`${seed}:${activePlayer || ''}`) : 0;

  const targetName = others.length > 0 ? others[baseIdx % others.length] : null;
  const otherName = others.length > 1 ? others[(baseIdx + 1) % others.length] : targetName;

  let formatted = text;

  if (formatted.includes('{target}')) {
    formatted = formatted.replaceAll('{target}', targetName || 'a willing player');
  }
  if (formatted.includes('{other}')) {
    formatted = formatted.replaceAll('{other}', otherName || 'another willing player');
  }

  const seatingFallback = (replacement: string) => (match: string) => {
    const startsUpper = match[0] === match[0].toUpperCase();
    return startsUpper ? replacement[0].toUpperCase() + replacement.slice(1) : replacement;
  };

  if (targetName) {
    formatted = formatted.replace(
      /\bthe (?:person|player) (?:sitting )?(?:to your left|on your left)\b/gi,
      () => targetName
    );
    formatted = formatted.replace(
      /\bthe (?:person|player) (?:sitting )?(?:to your right|on your right)\b/gi,
      () => otherName || targetName
    );
    formatted = formatted.replace(
      /\bthe (?:person|player) (?:sitting )?across from you\b/gi,
      () => otherName || targetName
    );
    formatted = formatted.replace(
      /\b(person|player) to your (?:left|right)(?='s|’s)\b/gi,
      () => targetName
    );
  } else if (playMode === 'online') {
    formatted = formatted.replace(
      /\bthe (?:person|player) (?:sitting )?(?:to your left|on your left|to your right|on your right|across from you)\b/gi,
      seatingFallback('a willing player')
    );
    formatted = formatted.replace(
      /\b(?:person|player) to your (?:left|right)(?='s|’s)\b/gi,
      seatingFallback('a willing player')
    );
  }

  return formatted;
}

/**
 * Step down prompt font size cleanly for long dares/truths so buttons remain visible above the fold.
 */
export function getDynamicPromptFontClass(text: string, variant: 'hero' | 'compact' = 'hero'): string {
  const len = text.length;
  if (variant === 'compact') {
    if (len > 150) return 'text-lg sm:text-xl md:text-2xl';
    if (len > 95) return 'text-xl sm:text-2xl md:text-3xl';
    return 'text-2xl sm:text-4xl';
  }
  if (len > 150) return 'text-lg sm:text-2xl md:text-3xl';
  if (len > 95) return 'text-xl sm:text-3xl md:text-4xl';
  return 'text-2xl sm:text-4xl md:text-5xl';
}
