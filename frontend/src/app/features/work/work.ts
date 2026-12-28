import { DOCUMENT } from '@angular/common';

import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  QueryList,
  ViewChild,
  ViewChildren,
  inject,
} from '@angular/core';

import { RouterLink } from '@angular/router';

import type { gsap } from 'gsap';

import {
  NavigationService,
} from '../../core/navigation/navigation.service';

import {
  MOTION_DURATION,
  MOTION_DISTANCE,
  MOTION_EASE,
  MOTION_STAGGER,
} from '../../animations/motion.config';

import {
  prefersReducedMotion,
} from '../../animations/motion.utils';

import {
  PORTFOLIO_GROUPS,
} from './models/project.model';

import {
  featuredFor,
} from './data/portfolio.data';

import {
  ProjectCard,
} from './components/project-card/project-card';

@Component({
  selector: 'app-work',
  standalone: true,
  imports: [
    RouterLink,
    ProjectCard,
  ],
  templateUrl: './work.html',
  styleUrl: './work.css',
})
export class Work implements AfterViewInit, OnDestroy {

  private readonly document = inject(DOCUMENT);

  private readonly navigation = inject(
    NavigationService,
  );

  @ViewChild('workSection')
  private workSection!: ElementRef<HTMLElement>;

  @ViewChildren('revealTarget', {
    read: ElementRef,
  })
  private revealTargets!: QueryList<ElementRef<HTMLElement>>;

  readonly groups = PORTFOLIO_GROUPS.map(group => ({
    ...group,
    projects: featuredFor(group.id),
  }));

  private unregisterSection?: () => void;

  private observer?: IntersectionObserver;

  private animationContext?: gsap.Context;

  private reducedMotionQuery?: MediaQueryList;

  private destroyed = false;

  private motionVersion = 0;

  private readonly revealedElements =
    new WeakSet<HTMLElement>();

  ngAfterViewInit(): void {

    this.unregisterSection =
      this.navigation.registerSection(
        'work',
        this.workSection.nativeElement,
      );

    this.initializeMotionPreference();
    this.refreshScrollReveal();

  }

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
      this.refreshScrollReveal();
    };

  private refreshScrollReveal(): void {

    this.cleanupMotion();

    if (
      this.destroyed ||
      prefersReducedMotion() ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }

    const version = this.motionVersion;

    this.observer = new IntersectionObserver(
      entries => {

        if (
          this.destroyed ||
          version !== this.motionVersion
        ) {
          return;
        }

        const targets: HTMLElement[] = [];

        for (const entry of entries) {

          if (!entry.isIntersecting) {
            continue;
          }

          const target = entry.target as HTMLElement;

          this.observer?.unobserve(target);

          if (!this.revealedElements.has(target)) {
            targets.push(target);
          }

        }

        if (targets.length) {
          void this.revealElements(targets, version);
        }

      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -5% 0px',
      },
    );

    this.revealTargets.forEach(({ nativeElement }) => {

      if (!this.revealedElements.has(nativeElement)) {
        this.observer?.observe(nativeElement);
      }

    });

  }

  private async revealElements(
    targets: HTMLElement[],
    version: number,
  ): Promise<void> {

    if (
      this.destroyed ||
      version !== this.motionVersion ||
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

      const section = this.workSection.nativeElement;

      const availableTargets = targets.filter(
        target =>
          section.contains(target) &&
          !this.revealedElements.has(target),
      );

      if (!availableTargets.length) {
        return;
      }

      this.animationContext ??= gsap.context(
        () => {},
        section,
      );

      this.animationContext.add(() => {

        gsap.from(availableTargets, {
          y: MOTION_DISTANCE.small,
          opacity: 0.75,
          duration: MOTION_DURATION.slow,
          ease: MOTION_EASE.entrance,
          stagger: MOTION_STAGGER.normal,
          clearProps: 'opacity,transform',
        });

      });

      availableTargets.forEach(target => {
        this.revealedElements.add(target);
      });

    } catch {
      // Optional animations must never hide portfolio content.
    }

  }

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

  }

}