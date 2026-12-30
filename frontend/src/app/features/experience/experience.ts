import { PortfolioStore } from '../../core/api/portfolio.store';
import { LoadState } from '../../core/api/load-state';
import type { TimelineGroup } from './models/experience.model';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';

import { DOCUMENT } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import type { gsap } from 'gsap';

import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_EASE,
} from '../../animations/motion.config';

import {
  prefersReducedMotion,
} from '../../animations/motion.utils';

import {
  PUBLIC_PROFILE,
  safeResumePath,
} from '../../core/content/public-profile';



import {
  Timeline,
} from './components/timeline/timeline';

@Component({
  selector: 'app-experience',
  standalone: true,
  imports: [Timeline, RouterLink, LoadState],
  templateUrl: './experience.html',
  styleUrl: './experience.css',
})
export class Experience implements AfterViewInit, OnDestroy {

  @ViewChild('experienceSection')
  private section!: ElementRef<HTMLElement>;

  readonly experienceResource = inject(PortfolioStore).experience.ensure();
  get groups(): readonly TimelineGroup[] {
    return [{
      id: 'professional', heading: 'Professional Experience',
      emptyMessage: 'Professional experience will be published here.',
      entries: this.experienceResource.data() ?? [],
    }];
  }

  readonly resume = safeResumePath(
    PUBLIC_PROFILE.resumePath,
  );

  private readonly document = inject(DOCUMENT);

  private readonly route = inject(ActivatedRoute);

  private observer?: IntersectionObserver;

  private context?: gsap.Context;

  private preference?: MediaQueryList;

  private returnFrame?: number;

  private destroyed = false;

  private version = 0;

  ngAfterViewInit(): void {

    this.scrollToExperienceIfRequested();

    const view = this.document.defaultView;

    if (typeof view?.matchMedia === 'function') {

      this.preference = view.matchMedia(
        '(prefers-reduced-motion: reduce)',
      );

      this.preference.addEventListener?.(
        'change',
        this.onPreference,
      );

    }

    if (
      prefersReducedMotion() ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }

    this.observer = new IntersectionObserver(
      entries => {

        if (
          !entries.some(entry => entry.isIntersecting)
        ) {
          return;
        }

        this.observer?.disconnect();

        void this.reveal(this.version);

      },
      {
        threshold: 0.1,
      },
    );

    this.observer.observe(
      this.section.nativeElement,
    );

  }

  /**
   * Return directly to the Experience section
   * when navigating back from Education or Certifications.
   */
  private scrollToExperienceIfRequested(): void {

    if (
      this.route.snapshot.fragment !== 'experience'
    ) {
      return;
    }

    const view = this.document.defaultView;

    if (
      !view ||
      typeof view.requestAnimationFrame !== 'function'
    ) {
      return;
    }

    this.returnFrame = view.requestAnimationFrame(() => {

      this.returnFrame = undefined;

      if (this.destroyed) {
        return;
      }

      const section = this.section.nativeElement;

      section.scrollIntoView?.({
        behavior: 'instant',
        block: 'start',
      });

      section.focus({
        preventScroll: true,
      });

    });

  }

  /**
   * Handle changes to reduced-motion preferences.
   */
  private readonly onPreference = (): void => {

    if (prefersReducedMotion()) {
      this.stopMotion();
    }

  };

  /**
   * Reveal Experience content using GSAP.
   */
  private async reveal(
    version: number,
  ): Promise<void> {

    try {

      const { gsap } = await import('gsap');

      if (
        this.destroyed ||
        version !== this.version ||
        prefersReducedMotion()
      ) {
        return;
      }

      this.context = gsap.context(() => {

        gsap.from('.experience-grid', {

          y: MOTION_DISTANCE.small,

          opacity: 0.85,

          duration: MOTION_DURATION.normal,

          ease: MOTION_EASE.entrance,

          clearProps: 'opacity,transform',

        });

      }, this.section.nativeElement);

    } catch {

      // Animation is optional.
      // Content remains visible if GSAP cannot load.

    }

  }

  /**
   * Stop active animations and observers.
   */
  private stopMotion(): void {

    this.version++;

    this.observer?.disconnect();

    this.context?.revert();

    this.context = undefined;

  }

  /**
   * Clean up animation, browser and scroll resources.
   */
  ngOnDestroy(): void {

    this.destroyed = true;

    if (this.returnFrame !== undefined) {

      this.document.defaultView?.cancelAnimationFrame(
        this.returnFrame,
      );

      this.returnFrame = undefined;

    }

    this.preference?.removeEventListener?.(
      'change',
      this.onPreference,
    );

    this.stopMotion();

  }

}