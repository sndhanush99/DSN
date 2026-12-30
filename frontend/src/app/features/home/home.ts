import { PortfolioStore } from '../../core/api/portfolio.store';
import { LoadState } from '../../core/api/load-state';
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
  MOTION_STAGGER,
} from '../../animations/motion.config';

import {
  prefersReducedMotion,
} from '../../animations/motion.utils';

import {
  NavigationService,
} from '../../core/navigation/navigation.service';

import {
  SectionId,
} from '../../core/navigation/navigation.model';

import { About } from '../about/about';

import { Work } from '../work/work';
import { Toolkit } from '../toolkit/toolkit';
import { Experience } from '../experience/experience';
import { Contact } from '../contact/contact';


@Component({
  selector: 'app-home',
  standalone: true,
  imports: [About, Work, Toolkit, Experience, Contact, LoadState],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements AfterViewInit, OnDestroy {

  private readonly document = inject(DOCUMENT);

  private readonly navigation = inject(NavigationService);

  @ViewChild('homeSection')
  private homeSection!: ElementRef<HTMLElement>;

  readonly profileResource = inject(PortfolioStore).profile.ensure();
  readonly profile = this.profileResource.data;
  // Preserve branded composition and LCP assets before the API responds.
  get headlineParts(): readonly [string, string] {
    const headline = this.profile()?.headline ?? 'Beyond The Code.';
    const [first = headline, ...rest] = headline.split(' ');
    return [first, rest.join(' ')];
  }
  readonly portraitUnavailable = signal(false);

  readonly actions = [
    {
      id: 'work',
      label: 'Explore my work',
      variant: 'primary',
    },
    {
      id: 'contact',
      label: "Let's talk",
      variant: 'secondary',
    },
  ] as const;

  private animationContext?: gsap.Context;

  private unregisterSection?: () => void;

  private reducedMotionQuery?: MediaQueryList;

  private pointerQuery?: MediaQueryList;

  private entranceFrame: number | null = null;

  private pointerFrame: number | null = null;

  private pointerEnabled = false;

  private destroyed = false;

  private pointerX = 0;

  private pointerY = 0;

  /**
   * Registers the hero as the Home navigation target.
   */
  ngAfterViewInit(): void {

    this.unregisterSection =
      this.navigation.registerSection(
        'home',
        this.homeSection.nativeElement,
      );

    this.initializeMotionPreferences();

    this.scheduleEntrance();
  }

  /**
   * Prevents navigation to unfinished sections.
   */
  isDestinationEnabled(id: SectionId): boolean {

    return this.navigation.isEnabled(id);
  }

  /**
   * Delegates CTA navigation to the shared navigation service.
   */
  navigateTo(
    event: MouseEvent,
    id: SectionId,
  ): void {

    this.navigation.navigate(event, id);
  }

  /**
   * Displays the background fallback if the portrait fails.
   */
  onPortraitError(): void {

    this.portraitUnavailable.set(true);
  }

  /**
   * Initializes motion and input-device media queries.
   */
  private initializeMotionPreferences(): void {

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

    this.pointerQuery = view.matchMedia(
      '(hover: hover) and (pointer: fine) and (min-width: 64rem)',
    );

    this.reducedMotionQuery.addEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );

    this.pointerQuery.addEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );

    this.syncPointerInteraction();
  }

  private readonly onMotionPreferenceChange =
    (): void => {

      if (prefersReducedMotion()) {
        this.stopEntranceAnimation();
      }

      this.syncPointerInteraction();
    };

  /**
   * Schedules optional entrance motion.
   * The main heading and portrait are never hidden.
   */
  private scheduleEntrance(): void {

    const view = this.document.defaultView;

    if (
      !view ||
      prefersReducedMotion() ||
      typeof view.requestAnimationFrame !== 'function'
    ) {
      return;
    }

    this.entranceFrame =
      view.requestAnimationFrame(() => {

        this.entranceFrame = null;

        void this.playEntrance();
      });
  }

  /**
   * Uses the existing GSAP dependency and centralized motion tokens.
   */
  private async playEntrance(): Promise<void> {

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
        prefersReducedMotion()
      ) {
        return;
      }

      this.animationContext = gsap.context(() => {

        gsap.from('.hero-motion-item', {

          y: MOTION_DISTANCE.small,

          duration: MOTION_DURATION.slow,

          ease: MOTION_EASE.entrance,

          stagger: MOTION_STAGGER.fast,

          clearProps: 'transform',

        });

      }, this.homeSection.nativeElement);

    } catch {

      // The static hero remains usable if optional motion fails.

    }
  }

  /**
   * Enables parallax only for precise desktop input devices.
   */
  private syncPointerInteraction(): void {

    const enabled =
      !prefersReducedMotion() &&
      this.pointerQuery?.matches === true;

    if (enabled === this.pointerEnabled) {
      return;
    }

    if (enabled) {
      this.enablePointerInteraction();
    } else {
      this.disablePointerInteraction();
    }
  }

  private enablePointerInteraction(): void {

    const section = this.homeSection.nativeElement;

    this.pointerEnabled = true;

    section.classList.add(
      'hero-parallax-enabled',
    );

    section.addEventListener(
      'pointermove',
      this.onPointerMove,
      { passive: true },
    );

    section.addEventListener(
      'pointerleave',
      this.onPointerLeave,
      { passive: true },
    );
  }

  private disablePointerInteraction(): void {

    const section = this.homeSection.nativeElement;

    this.pointerEnabled = false;

    section.removeEventListener(
      'pointermove',
      this.onPointerMove,
    );

    section.removeEventListener(
      'pointerleave',
      this.onPointerLeave,
    );

    section.classList.remove(
      'hero-parallax-enabled',
    );

    this.resetPointerPosition();
  }

  /**
   * Stores pointer coordinates without triggering Angular renders.
   */
  private readonly onPointerMove =
    (event: PointerEvent): void => {

      if (!this.pointerEnabled) {
        return;
      }

      this.pointerX = event.clientX;

      this.pointerY = event.clientY;

      const view = this.document.defaultView;

      if (
        !view ||
        this.pointerFrame !== null ||
        typeof view.requestAnimationFrame !== 'function'
      ) {
        return;
      }

      this.pointerFrame =
        view.requestAnimationFrame(() => {

          this.pointerFrame = null;

          this.updatePointerPosition();
        });
    };

  private readonly onPointerLeave =
    (): void => {

      this.resetPointerPosition();
    };

  /**
   * Applies a very small composition shift to the background only.
   */
  private updatePointerPosition(): void {

    if (!this.pointerEnabled) {
      return;
    }

    const section = this.homeSection.nativeElement;

    const bounds = section.getBoundingClientRect();

    if (
      bounds.width <= 0 ||
      bounds.height <= 0
    ) {
      return;
    }

    const normalizedX = Math.max(
      -1,
      Math.min(
        1,
        (
          (this.pointerX - bounds.left) /
          bounds.width
        ) * 2 - 1,
      ),
    );

    const normalizedY = Math.max(
      -1,
      Math.min(
        1,
        (
          (this.pointerY - bounds.top) /
          bounds.height
        ) * 2 - 1,
      ),
    );

    section.style.setProperty(
      '--hero-pointer-x',
      `${normalizedX * -8}px`,
    );

    section.style.setProperty(
      '--hero-pointer-y',
      `${normalizedY * -6}px`,
    );
  }

  private resetPointerPosition(): void {

    const view = this.document.defaultView;

    if (this.pointerFrame !== null) {

      view?.cancelAnimationFrame(
        this.pointerFrame,
      );

      this.pointerFrame = null;
    }

    const section = this.homeSection.nativeElement;

    section.style.removeProperty(
      '--hero-pointer-x',
    );

    section.style.removeProperty(
      '--hero-pointer-y',
    );
  }

  private stopEntranceAnimation(): void {

    const view = this.document.defaultView;

    if (this.entranceFrame !== null) {

      view?.cancelAnimationFrame(
        this.entranceFrame,
      );

      this.entranceFrame = null;
    }

    this.animationContext?.revert();

    this.animationContext = undefined;
  }

  /**
   * Cleans up all registered sections, motion and browser listeners.
   */
  ngOnDestroy(): void {

    this.destroyed = true;

    this.stopEntranceAnimation();

    if (this.homeSection) {
      this.disablePointerInteraction();
    }

    this.reducedMotionQuery?.removeEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );

    this.pointerQuery?.removeEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );

    this.unregisterSection?.();
  }
}