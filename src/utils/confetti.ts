import confetti, { Options } from 'canvas-confetti';

/**
 * Fires confetti only when the user has not requested reduced motion.
 */
export function fireConfetti(options?: Options): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    confetti(options);
  } catch {
    // Ignore in environments without canvas support
  }
}
