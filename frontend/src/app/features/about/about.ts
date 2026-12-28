import { DOCUMENT } from '@angular/common';

import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';

import type { gsap } from 'gsap';

import {
  MOTION_DURATION,
  MOTION_DISTANCE,
  MOTION_EASE,
} from '../../animations/motion.config';

import {
  prefersReducedMotion,
} from '../../animations/motion.utils';

import {
  NavigationService,
} from '../../core/navigation/navigation.service';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [],
  templateUrl: './about.html',
  styleUrl: './about.css',
})
export class About implements AfterViewInit, OnDestroy {

  private readonly document = inject(DOCUMENT);

  private readonly navigation = inject(
    NavigationService,
  );

  @ViewChild('aboutSection')
  private aboutSection!: ElementRef<HTMLElement>;

  readonly portraitUnavailable = signal(false);

  readonly identities = [

    {
      id: 'engineering',
      title: 'Software Development',
      description:
        'Building thoughtful digital experiences through clean code, technology and problem-solving.',
      interests: [
        'Engineering',
        'Web Development',
        'Technology',
      ],
    },

    {
      id: 'photography',
      title: 'Photography',
      description:
        'Exploring light, composition and perspective to capture meaningful moments.',
      interests: [
        'Composition',
        'Storytelling',
        'Visual Arts',
      ],
    },

    {
      id: 'editing',
      title: 'Video Editing',
      description:
        'Transforming ideas and captured moments into engaging visual stories.',
      interests: [
        'Editing',
        'Cinematic Visuals',
        'Creative Direction',
      ],
    },

  ] as const;

  private observer?: IntersectionObserver;

  private animationContext?: gsap.Context;

  private reducedMotionQuery?: MediaQueryList;

  private unregisterSection?: () => void;

  private motionVersion = 0;

  private destroyed = false;

  private readonly revealedElements =
    new Set<HTMLElement>();

  ngAfterViewInit(): void {

    this.unregisterSection =
      this.navigation.registerSection(
        'about',
        this.aboutSection.nativeElement,
      );

    this.initializeMotionPreference();

    this.initializeScrollReveal();

  }

  onPortraitError(): void {

    this.portraitUnavailable.set(true);

  }

  /**
   * Watches reduced-motion preference changes.
   */
  private initializeMotionPreference(): void {

    const view = this.document.defaultView;

    if (
      !view ||
      typeof view.matchMedia !== 'function'
    ) {
      return;
    }

    this.reducedMotionQuery = view.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    this.reducedMotionQuery.addEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );

  }

  private readonly onMotionPreferenceChange =
    (): void => {

      this.cleanupMotion();

      if (!prefersReducedMotion()) {
        this.initializeScrollReveal();
      }

    };

  /**
   * Detects elements entering the viewport.
   */
  private initializeScrollReveal(): void {

    if (
      this.destroyed ||
      prefersReducedMotion() ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }

    const section =
      this.aboutSection.nativeElement;

    const targets = section.querySelectorAll<HTMLElement>(
      '[data-about-reveal]',
    );

    this.observer = new IntersectionObserver(

      entries => {

        for (const entry of entries) {

          if (!entry.isIntersecting) {
            continue;
          }

          const target =
            entry.target as HTMLElement;

          this.observer?.unobserve(target);

          if (this.revealedElements.has(target)) {
            continue;
          }

          this.revealedElements.add(target);

          void this.revealElement(target);

        }

      },

      {
        threshold: 0.12,
        rootMargin: '0px 0px -5% 0px',
      },

    );

    targets.forEach(target => {

      if (!this.revealedElements.has(target)) {
        this.observer?.observe(target);
      }

    });

  }

  /**
   * Runs a lightweight GSAP reveal when content enters view.
   */
  private async revealElement(
    target: HTMLElement,
  ): Promise<void> {

    const version = this.motionVersion;

    if (
      this.destroyed ||
      prefersReducedMotion()
    ) {
      return;
    }

    try {

      const { gsap } = await import('gsap');

      if (
        this.destroyed ||
        version !== this.motionVersion ||
        prefersReducedMotion()
      ) {
        return;
      }

      this.animationContext ??= gsap.context(
        () => {},
        this.aboutSection.nativeElement,
      );

      this.animationContext.add(() => {

        gsap.from(target, {

          y: MOTION_DISTANCE.small,

          opacity: 0.75,

          duration: MOTION_DURATION.slow,

          ease: MOTION_EASE.entrance,

          clearProps: 'opacity,transform',

        });

      });

    } catch {

      // Content remains visible if optional animation fails.

    }

  }

  /**
   * Removes observers and restores animated elements.
   */
  private cleanupMotion(): void {

    this.motionVersion++;

    this.observer?.disconnect();

    this.observer = undefined;

    this.animationContext?.revert();

    this.animationContext = undefined;

  }

  ngOnDestroy(): void {

    this.destroyed = true;

    this.cleanupMotion();

    this.reducedMotionQuery?.removeEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );

    this.unregisterSection?.();

    this.revealedElements.clear();

  }

  readonly workLinks = [
  '#work-software',
  '#work-photography',
  '#work-video',
] as const;
}