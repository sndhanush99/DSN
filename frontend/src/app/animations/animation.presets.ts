
import { gsap } from 'gsap';

import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_DISTANCE,
  MOTION_STAGGER,
} from './motion.config';

/**
 * Standard fade-up entrance.
 */
export function fadeUpPreset(): gsap.TweenVars {
  return {
    opacity: 0,
    y: MOTION_DISTANCE.medium,
    duration: MOTION_DURATION.slow,
    ease: MOTION_EASE.entrance,
    stagger: MOTION_STAGGER.normal,
    clearProps: 'opacity,transform',
  };
}

/**
 * Cinematic hero entrance.
 */
export function heroEntrancePreset(): gsap.TweenVars {
  return {
    opacity: 0,
    y: MOTION_DISTANCE.large,
    duration: MOTION_DURATION.hero,
    ease: MOTION_EASE.cinematic,
    stagger: MOTION_STAGGER.normal,
    clearProps: 'opacity,transform',
  };
}

/**
 * Standard section reveal.
 */
export function sectionRevealPreset(): gsap.TweenVars {
  return {
    opacity: 0,
    y: MOTION_DISTANCE.medium,
    duration: MOTION_DURATION.reveal,
    ease: MOTION_EASE.entrance,
    stagger: MOTION_STAGGER.normal,
    clearProps: 'opacity,transform',
  };
}

/**
 * Subtle scale entrance.
 */
export function scaleRevealPreset(): gsap.TweenVars {
  return {
    opacity: 0,
    scale: 0.96,
    duration: MOTION_DURATION.slow,
    ease: MOTION_EASE.standard,
    clearProps: 'opacity,transform',
  };
}
