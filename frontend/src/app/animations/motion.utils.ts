
/**
 * DSN — Beyond the Code
 * Shared motion accessibility utilities.
 */

/**
 * Checks whether the user prefers reduced motion.
 * Defaults to reduced motion in non-browser environments.
 */
export function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return true;
  }

  return window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
}
