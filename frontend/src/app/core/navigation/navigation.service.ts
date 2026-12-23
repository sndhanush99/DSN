import { DOCUMENT } from '@angular/common';

import {
  inject,
  Injectable,
  signal,
} from '@angular/core';

import {
  NavigationEnd,
  Router,
} from '@angular/router';

import { NAVIGATION_ITEMS } from './navigation.config';
import { SectionId } from './navigation.model';

import {
  prefersReducedMotion,
} from '../../animations/motion.utils';

export function isPlainClick(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

@Injectable({
  providedIn: 'root',
})
export class NavigationService {

  private readonly document = inject(DOCUMENT);

  private readonly router = inject(Router);

  private readonly activeSectionState =
    signal<SectionId>('home');

  private readonly scrolledState = signal(false);

  readonly activeSection =
    this.activeSectionState.asReadonly();

  readonly scrolled =
    this.scrolledState.asReadonly();

  private readonly sections =
    new Map<SectionId, HTMLElement>();

  private header?: HTMLElement;

  private frame: number | null = null;

  private destinationFrame: number | null = null;

  private connectionVersion = 0;

  /**
   * Checks whether a navigation destination is enabled.
   */
  isEnabled(id: SectionId): boolean {
    return NAVIGATION_ITEMS.some(
      item => item.id === id && item.enabled,
    );
  }

  /**
   * Registers a page section and returns its cleanup function.
   */
  registerSection(
    id: SectionId,
    element: HTMLElement,
  ): () => void {

    this.sections.set(id, element);

    this.refresh();

    if (
      this.readFragment() === id &&
      this.isEnabled(id)
    ) {
      this.queueDestination(id);
    }

    return () => {
      if (this.sections.get(id) === element) {
        this.sections.delete(id);
        this.refresh();
      }
    };
  }

  /**
   * Connects browser scrolling, resizing and router events.
   */
  connect(header: HTMLElement): () => void {

    this.connectionVersion++;

    this.header = header;

    const view = this.document.defaultView;

    if (!view) {
      return () => {
        this.connectionVersion++;
        this.header = undefined;
      };
    }

    const onScroll = () =>
      this.scheduleRefresh();

    const onResize = () =>
      this.scheduleRefresh();

    view.addEventListener('scroll', onScroll, {
      passive: true,
    });

    view.addEventListener('resize', onResize, {
      passive: true,
    });

    const subscription =
      this.router.events.subscribe(event => {

        if (event instanceof NavigationEnd) {

          const fragment = this.readFragment();

          if (fragment) {
            this.queueDestination(fragment);
          }

          this.scheduleRefresh();
        }

      });

    this.refresh();

    const fragment = this.readFragment();

    if (fragment) {
      this.queueDestination(fragment);
    }

    return () => {

      this.connectionVersion++;

      view.removeEventListener(
        'scroll',
        onScroll,
      );

      view.removeEventListener(
        'resize',
        onResize,
      );

      subscription.unsubscribe();

      if (this.frame !== null) {

        view.cancelAnimationFrame(this.frame);

        this.frame = null;
      }

      if (this.destinationFrame !== null) {

        view.cancelAnimationFrame(
          this.destinationFrame,
        );

        this.destinationFrame = null;
      }

      this.header = undefined;
    };
  }

  /**
   * Handles navigation clicks while preserving modified clicks.
   */
  navigate(
    event: MouseEvent,
    id: SectionId,
    brand = false,
  ): boolean {

    if (!this.isEnabled(id)) {
      event.preventDefault();
      return false;
    }

    if (!isPlainClick(event)) {
      return false;
    }

    event.preventDefault();

    const destination = this.router.createUrlTree(
      ['/'],
      {
        fragment: brand ? undefined : id,
      },
    );

    const version = this.connectionVersion;

    void this.router.navigateByUrl(destination).then(

      () => {

        if (version === this.connectionVersion) {
          this.queueDestination(id, true);
        }

      },

      () => {

        if (version === this.connectionVersion) {
          this.refresh();
        }

      },

    );

    return true;
  }

  /**
   * Scrolls to a registered section and optionally moves focus.
   */
  scrollToSection(
    id: SectionId,
    focus = false,
  ): boolean {

    if (!this.isEnabled(id)) {
      return false;
    }

    const section = this.sections.get(id);

    if (!section) {
      return false;
    }

    if (
      typeof section.scrollIntoView === 'function'
    ) {

      section.scrollIntoView({

        behavior: prefersReducedMotion()
          ? 'instant'
          : 'smooth',

        block: 'start',

      });

    }

    if (focus) {

      section.focus({
        preventScroll: true,
      });

    }

    this.activeSectionState.set(id);

    return true;
  }

  /**
   * Updates the header scroll state and active navigation section.
   */
  refresh(): void {

    const view = this.document.defaultView;

    if (!view) {
      return;
    }

    this.scrolledState.set(
      view.scrollY > 24,
    );

    const headerBottom =
      this.header?.getBoundingClientRect().bottom ?? 0;

    const activationLine =
      headerBottom + view.innerHeight * 0.15;

    const available = [...this.sections.entries()]

      .filter(([id]) =>
        this.isEnabled(id),
      )

      .map(([id, section]) => ({
        id,
        top: section.getBoundingClientRect().top,
      }))

      .sort((a, b) => a.top - b.top);

    if (!available.length) {

      this.activeSectionState.set('home');

      return;
    }

    let active = available[0].id;

    for (const section of available) {

      if (section.top <= activationLine) {
        active = section.id;
      }

    }

    this.activeSectionState.set(active);
  }

  /**
   * Limits scroll-state updates to one per animation frame.
   */
  private scheduleRefresh(): void {

    const view = this.document.defaultView;

    if (!view) {
      return;
    }

    if (
      typeof view.requestAnimationFrame !== 'function'
    ) {

      this.refresh();

      return;
    }

    if (this.frame !== null) {
      return;
    }

    this.frame = view.requestAnimationFrame(() => {

      this.frame = null;

      this.refresh();

    });
  }

  /**
   * Schedules section scrolling after navigation.
   */
  private queueDestination(
    id: SectionId,
    focus = false,
  ): void {

    const view = this.document.defaultView;

    if (
      !view ||
      typeof view.requestAnimationFrame !== 'function'
    ) {

      this.scrollToSection(id, focus);

      return;
    }

    if (this.destinationFrame !== null) {

      view.cancelAnimationFrame(
        this.destinationFrame,
      );

    }

    this.destinationFrame =
      view.requestAnimationFrame(() => {

        this.destinationFrame = null;

        this.scrollToSection(id, focus);

      });
  }

  /**
   * Reads the current URL fragment and validates its availability.
   */
  private readFragment(): SectionId | undefined {

    const fragment =
      this.router.parseUrl(this.router.url).fragment ??

      this.document.defaultView?.location.hash.slice(1);

    return NAVIGATION_ITEMS.find(
      item => item.id === fragment && item.enabled,
    )?.id;
  }
}