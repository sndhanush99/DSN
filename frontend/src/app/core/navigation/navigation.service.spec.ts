import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { vi } from 'vitest';

import {
  NavigationService,
} from './navigation.service';

describe('NavigationService', () => {
  let service: NavigationService;

  let originalScrollY:
    PropertyDescriptor | undefined;

  function createSection(top = 0): HTMLElement {
    const section = document.createElement('section');

    section.tabIndex = -1;

    section.scrollIntoView = vi.fn();
    section.focus = vi.fn();

    vi.spyOn(
      section,
      'getBoundingClientRect',
    ).mockReturnValue(
      new DOMRect(0, top, 100, 500),
    );

    return section;
  }

  function mockMotionPreference(reduced: boolean): void {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: reduced &&
          query.includes('prefers-reduced-motion: reduce'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
  }

  beforeEach(() => {
    originalScrollY = Object.getOwnPropertyDescriptor(
      window,
      'scrollY',
    );

    mockMotionPreference(true);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
      ],
    });

    service = TestBed.inject(NavigationService);
  });

  afterEach(() => {
    if (originalScrollY) {
      Object.defineProperty(
        window,
        'scrollY',
        originalScrollY,
      );
    } else {
      Reflect.deleteProperty(window, 'scrollY');
    }

    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize Home as the active section', () => {
    expect(service.activeSection()).toBe('home');
  });

  it('should enable only implemented destinations', () => {
    expect(service.isEnabled('home')).toBe(true);

    expect(service.isEnabled('about')).toBe(false);
    expect(service.isEnabled('work')).toBe(false);
    expect(service.isEnabled('contact')).toBe(false);
  });

  it('should use instant scrolling when reduced motion is preferred', () => {
    const home = createSection();

    const unregister = service.registerSection(
      'home',
      home,
    );

    expect(
      service.scrollToSection('home', true),
    ).toBe(true);

    expect(home.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'instant',
      block: 'start',
    });

    expect(home.focus).toHaveBeenCalledWith({
      preventScroll: true,
    });

    unregister();
  });

  it('should use smooth scrolling normally', () => {
    mockMotionPreference(false);

    const home = createSection();

    const unregister = service.registerSection(
      'home',
      home,
    );

    service.scrollToSection('home');

    expect(home.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    });

    unregister();
  });

  it('should reject navigation to disabled sections', () => {
    const about = createSection();

    const unregister = service.registerSection(
      'about',
      about,
    );

    expect(
      service.scrollToSection('about'),
    ).toBe(false);

    expect(
      about.scrollIntoView,
    ).not.toHaveBeenCalled();

    unregister();
  });

  it('should remove unregistered section references', () => {
    const home = createSection();

    const unregister = service.registerSection(
      'home',
      home,
    );

    unregister();

    expect(
      service.scrollToSection('home'),
    ).toBe(false);
  });

  it('should update the scrolled state', () => {
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: 100,
    });

    service.refresh();

    expect(service.scrolled()).toBe(true);

    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: 0,
    });

    service.refresh();

    expect(service.scrolled()).toBe(false);
  });

  it('should track future enabled sections based on their position', () => {
    // Enable future sections only inside this isolated test.
    vi.spyOn(service, 'isEnabled').mockReturnValue(true);

    const home = createSection(-600);
    const about = createSection(20);
    const work = createSection(2000);

    const unregisterHome = service.registerSection('home', home);
    const unregisterAbout = service.registerSection('about', about);
    const unregisterWork = service.registerSection('work', work);

    service.refresh();

    expect(service.activeSection()).toBe('about');

    unregisterHome();
    unregisterAbout();
    unregisterWork();
  });

  it('should preserve modified link clicks', () => {
    const event = new MouseEvent('click', {
      ctrlKey: true,
      cancelable: true,
    });

    expect(
      service.navigate(event, 'home'),
    ).toBe(false);

    expect(event.defaultPrevented).toBe(false);
  });

  it('should remove browser listeners during cleanup', () => {
    const header = document.createElement('header');

    const add = vi.spyOn(
      window,
      'addEventListener',
    );

    const remove = vi.spyOn(
      window,
      'removeEventListener',
    );

    const disconnect = service.connect(header);

    const scrollHandler = add.mock.calls.find(
      call => call[0] === 'scroll',
    )?.[1];

    const resizeHandler = add.mock.calls.find(
      call => call[0] === 'resize',
    )?.[1];

    expect(scrollHandler).toBeDefined();
    expect(resizeHandler).toBeDefined();

    disconnect();

    expect(remove).toHaveBeenCalledWith(
      'scroll',
      scrollHandler,
    );

    expect(remove).toHaveBeenCalledWith(
      'resize',
      resizeHandler,
    );
  });
});