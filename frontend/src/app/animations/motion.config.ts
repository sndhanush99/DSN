
/**
 * DSN — Beyond the Code
 * Centralized GSAP motion configuration.
 *
 * GSAP durations and delays are measured in seconds.
 */

export const MOTION_DURATION = {
  fast: 0.2,
  normal: 0.4,
  slow: 0.8,
  reveal: 1,
  hero: 1.5,
} as const;

export const MOTION_EASE = {
  standard: 'power2.out',
  entrance: 'power3.out',
  cinematic: 'power4.out',
  exit: 'power2.in',
  smooth: 'power2.inOut',
} as const;

export const MOTION_DISTANCE = {
  small: 16,
  medium: 32,
  large: 64,
} as const;

export const MOTION_STAGGER = {
  fast: 0.08,
  normal: 0.12,
  slow: 0.2,
} as const;
