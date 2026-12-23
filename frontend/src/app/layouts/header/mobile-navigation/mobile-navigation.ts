import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnChanges,
  OnDestroy,
  inject,
  input,
  output,
} from '@angular/core';

import { gsap } from 'gsap';

import { MOBILE_NAVIGATION_ITEMS } from '../../../core/navigation/navigation.config';

import { NavigationItem } from '../../../core/navigation/navigation.model';

import { NavigationService } from '../../../core/navigation/navigation.service';

import {
  MOTION_DURATION,
  MOTION_DISTANCE,
  MOTION_EASE,
  MOTION_STAGGER,
} from '../../../animations/motion.config';

import { prefersReducedMotion } from '../../../animations/motion.utils';

@Component({
  selector: 'app-mobile-navigation',
  standalone: true,
  templateUrl: './mobile-navigation.html',
  styleUrl: './mobile-navigation.css',
})
export class MobileNavigation
  implements AfterViewInit, OnChanges, OnDestroy {

  private readonly document = inject(DOCUMENT);

  private readonly host: ElementRef<HTMLElement> =
    inject(ElementRef);

  private readonly navigation = inject(NavigationService);

  readonly isOpen = input(false);
  readonly closeRequested = output<void>();

  readonly mobileNavItems = MOBILE_NAVIGATION_ITEMS;
  readonly activeSection = this.navigation.activeSection;

  private animationContext?: gsap.Context;
  private animationFrame: number | null = null;
  private viewReady = false;

  private motionPreference?: MediaQueryList;

  private readonly onMotionPreferenceChange = (
    event: MediaQueryListEvent,
  ): void => {
    if (event.matches) {
      this.cleanupAnimation();
    }
  };

  ngAfterViewInit(): void {
    this.viewReady = true;

    this.motionPreference =
      this.document.defaultView?.matchMedia?.(
        '(prefers-reduced-motion: reduce)',
      );

    this.motionPreference?.addEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );

    this.updateAnimation();
  }

  ngOnChanges(): void {
    if (this.viewReady) {
      this.updateAnimation();
    }
  }

  getMobileLabel(item: NavigationItem): string {
    return item.mobileLabel ?? item.label;
  }

  onNavigate(
    event: MouseEvent,
    item: NavigationItem,
  ): void {
    const handled = this.navigation.navigate(
      event,
      item.id,
    );

    if (handled) {
      this.requestClose();
    }
  }

  requestClose(): void {
    this.closeRequested.emit();
  }

  ngOnDestroy(): void {
    this.cleanupAnimation();

    this.motionPreference?.removeEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );
  }

  private updateAnimation(): void {
    this.cleanupAnimation();

    if (!this.isOpen() || prefersReducedMotion()) {
      return;
    }

    const view = this.document.defaultView;

    if (
      !view ||
      typeof view.requestAnimationFrame !== 'function'
    ) {
      return;
    }

    this.animationFrame = view.requestAnimationFrame(() => {
      this.animationFrame = null;

      if (!this.isOpen() || prefersReducedMotion()) {
        return;
      }

      this.animationContext = gsap.context(() => {
        const timeline = gsap.timeline();

        timeline.from('.mobile-nav-row', {
          opacity: 0,
          y: MOTION_DISTANCE.small,
          duration: MOTION_DURATION.normal,
          ease: MOTION_EASE.entrance,
          stagger: MOTION_STAGGER.fast,
          clearProps: 'opacity,transform',
        });

        timeline.from(
          '.mobile-navigation-footer',
          {
            opacity: 0,
            duration: MOTION_DURATION.normal,
            ease: MOTION_EASE.standard,
            clearProps: 'opacity',
          },
          '-=0.2',
        );
      }, this.host.nativeElement);
    });
  }

  private cleanupAnimation(): void {
    if (this.animationFrame !== null) {
      this.document.defaultView?.cancelAnimationFrame(
        this.animationFrame,
      );

      this.animationFrame = null;
    }

    this.animationContext?.revert();
    this.animationContext = undefined;
  }
}