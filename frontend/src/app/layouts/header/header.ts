import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';

import { gsap } from 'gsap';

import {
  DESKTOP_NAVIGATION_ITEMS,
  CONTACT_NAVIGATION_ITEM,
  MOBILE_NAVIGATION_ITEMS,
} from '../../core/navigation/navigation.config';

import { NavigationItem } from '../../core/navigation/navigation.model';

import { NavigationService } from '../../core/navigation/navigation.service';

import {
  MOTION_DURATION,
  MOTION_DISTANCE,
  MOTION_EASE,
  MOTION_STAGGER,
} from '../../animations/motion.config';

import { prefersReducedMotion } from '../../animations/motion.utils';

import { DesktopNavigation } from './desktop-navigation/desktop-navigation';
import { MobileNavigation } from './mobile-navigation/mobile-navigation';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    DesktopNavigation,
    MobileNavigation,
  ],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header implements AfterViewInit, OnDestroy {
  private readonly document = inject(DOCUMENT);

  private readonly host: ElementRef<HTMLElement> =
    inject(ElementRef);

  private readonly navigation = inject(NavigationService);

  @ViewChild('menuToggle')
  private menuToggle?: ElementRef<HTMLButtonElement>;

  @ViewChild('mobileNavigation', {
    read: ElementRef,
  })
  private mobileNavigation?: ElementRef<HTMLElement>;

  readonly menuOpen = signal(false);
  readonly isScrolled = this.navigation.scrolled;

  readonly desktopNavItems = DESKTOP_NAVIGATION_ITEMS;
  readonly mobileNavItems = MOBILE_NAVIGATION_ITEMS;
  readonly contactNavItem = CONTACT_NAVIGATION_ITEM;

  private previousBodyOverflow: string | null = null;

  private readonly inertElements = new Map<
    HTMLElement,
    string | null
  >();

  private animationContext?: gsap.Context;
  private disconnectNavigation?: () => void;

  private motionPreference?: MediaQueryList;

  private readonly onMotionPreferenceChange = (
    event: MediaQueryListEvent,
  ): void => {
    if (event.matches) {
      this.animationContext?.revert();
      this.animationContext = undefined;
    }
  };

  ngAfterViewInit(): void {
    this.disconnectNavigation = this.navigation.connect(
      this.host.nativeElement,
    );

    this.initializeEntranceAnimation();

    this.motionPreference =
      this.document.defaultView?.matchMedia?.(
        '(prefers-reduced-motion: reduce)',
      );

    this.motionPreference?.addEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );
  }

  getMobileLabel(item: NavigationItem): string {
    return item.mobileLabel ?? item.label;
  }

  onBrandClick(event: MouseEvent): void {
    const handled = this.navigation.navigate(
      event,
      'home',
      true,
    );

    if (handled) {
      this.closeMenu(false);
    }
  }

  toggleMenu(): void {
    if (this.menuOpen()) {
      this.closeMenu();
      return;
    }

    this.openMenu();
  }

  openMenu(): void {
    if (this.menuOpen() || this.isDesktop()) {
      return;
    }

    this.menuOpen.set(true);

    this.lockPage();

    this.menuToggle?.nativeElement.focus({
      preventScroll: true,
    });
  }

  closeMenu(restoreFocus = true): void {
    if (!this.menuOpen()) {
      return;
    }

    this.menuOpen.set(false);

    this.unlockPage();

    if (restoreFocus && !this.isDesktop()) {
      this.menuToggle?.nativeElement.focus({
        preventScroll: true,
      });
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (!this.isDesktop() || !this.menuOpen()) {
      return;
    }

    this.closeMenu(false);

    this.host.nativeElement
      .querySelector<HTMLElement>('.header-brand')
      ?.focus({
        preventScroll: true,
      });
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.menuOpen()) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeMenu();
      return;
    }

    if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  }

  ngOnDestroy(): void {
    this.animationContext?.revert();

    this.disconnectNavigation?.();

    this.motionPreference?.removeEventListener?.(
      'change',
      this.onMotionPreferenceChange,
    );

    this.unlockPage();
  }

  private initializeEntranceAnimation(): void {
    if (prefersReducedMotion()) {
      return;
    }

    this.animationContext = gsap.context(() => {
      gsap.from(
        '.header-brand, .desktop-navigation .nav-link:not([aria-disabled="true"]), .mobile-menu-toggle',
        {
          opacity: 0,
          y: -MOTION_DISTANCE.small,
          duration: MOTION_DURATION.slow,
          ease: MOTION_EASE.entrance,
          stagger: MOTION_STAGGER.fast,
          clearProps: 'opacity,transform',
        },
      );
    }, this.host.nativeElement);
  }

  private isDesktop(): boolean {
    const view = this.document.defaultView;

    if (!view) {
      return false;
    }

    return typeof view.matchMedia === 'function'
      ? view.matchMedia('(min-width: 64rem)').matches
      : view.innerWidth >= 1024;
  }

  private lockPage(): void {
    const body = this.document.body;

    this.previousBodyOverflow = body.style.overflow;
    body.style.overflow = 'hidden';

    const elements =
      this.document.querySelectorAll<HTMLElement>(
        'main, app-footer',
      );

    for (const element of elements) {
      if (this.host.nativeElement.contains(element)) {
        continue;
      }

      this.inertElements.set(
        element,
        element.getAttribute('inert'),
      );

      element.setAttribute('inert', '');
    }
  }

  private unlockPage(): void {
    if (this.previousBodyOverflow !== null) {
      this.document.body.style.overflow =
        this.previousBodyOverflow;

      this.previousBodyOverflow = null;
    }

    for (const [element, originalValue] of this.inertElements) {
      if (originalValue === null) {
        element.removeAttribute('inert');
      } else {
        element.setAttribute('inert', originalValue);
      }
    }

    this.inertElements.clear();
  }

  private trapFocus(event: KeyboardEvent): void {
    const brand =
      this.host.nativeElement.querySelector<HTMLElement>(
        '.header-brand',
      );

    const toggle = this.menuToggle?.nativeElement;

    const mobileLinks = Array.from(
      this.mobileNavigation?.nativeElement
        .querySelectorAll<HTMLElement>(
          'a[href]:not([aria-disabled="true"])',
        ) ?? [],
    );

    const focusable = [
      brand,
      toggle,
      ...mobileLinks,
    ].filter(
      (element): element is HTMLElement => !!element,
    );

    if (!focusable.length) {
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    const active = this.document.activeElement;

    if (
      !focusable.includes(active as HTMLElement) ||
      (event.shiftKey && active === first) ||
      (!event.shiftKey && active === last)
    ) {
      event.preventDefault();

      (event.shiftKey ? last : first).focus({
        preventScroll: true,
      });
    }
  }
}