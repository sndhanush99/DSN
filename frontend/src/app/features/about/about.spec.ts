import { providePortfolioFixtures } from '../../core/api/portfolio.fixtures';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { provideRouter } from '@angular/router';

import { vi } from 'vitest';

import { About } from './about';

import {
  NavigationService,
} from '../../core/navigation/navigation.service';

describe('About', () => {

  let fixture: ComponentFixture<About>;

  let component: About;

  let element: HTMLElement;

  let navigation: NavigationService;

  let observerSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {

    vi.stubGlobal(

      'matchMedia',

      vi.fn((query: string) => ({

        matches: query.includes(
          'prefers-reduced-motion: reduce',
        ),

        media: query,

        onchange: null,

        addListener: vi.fn(),

        removeListener: vi.fn(),

        addEventListener: vi.fn(),

        removeEventListener: vi.fn(),

        dispatchEvent: vi.fn(),

      })),

    );

    observerSpy = vi.fn();

    vi.stubGlobal(
      'IntersectionObserver',
      observerSpy,
    );

    await TestBed.configureTestingModule({

      imports: [About],

      providers: [
        providePortfolioFixtures(),
        provideRouter([]),
      ],

    }).compileComponents();

    navigation = TestBed.inject(
      NavigationService,
    );

    fixture = TestBed.createComponent(About);

    component = fixture.componentInstance;

    element = fixture.nativeElement as HTMLElement;

    fixture.detectChanges();

    await fixture.whenStable();

  });

  afterEach(() => {

    fixture?.destroy();

    vi.restoreAllMocks();

    vi.unstubAllGlobals();

  });

  it('should create the About component', () => {

    expect(component).toBeTruthy();

  });

  it('should expose an accessible About navigation target', () => {

    const section = element.querySelector('#about');

    expect(section).not.toBeNull();

    expect(
      section?.getAttribute('tabindex'),
    ).toBe('-1');

    expect(
      section?.getAttribute('aria-labelledby'),
    ).toBe('about-heading');

  });

  it('should display the approved About heading', () => {

    const heading = element.querySelector(
      '#about-heading',
    );

    expect(heading?.textContent).toContain(
      'Where logic meets',
    );

    expect(heading?.textContent).toContain(
      'creativity.',
    );

  });

  it('should display the personal introduction', () => {

    const introduction = element.querySelector(
      '.about-introduction',
    );

    expect(introduction?.textContent).toContain(
      "I'm Dhanush",
    );

    expect(introduction?.textContent).toContain(
      'software developer',
    );

  });

  it('should render three professional identity cards', () => {

    const titles = Array.from(

      element.querySelectorAll(
        '.about-card-title',
      ),

    ).map(title => title.textContent?.trim());

    expect(titles).toEqual([

      'Software Development',

      'Photography',

      'Video Editing',

    ]);

  });

  it('should lazy load the About portrait', () => {

    const portrait = element.querySelector(
      '.about-portrait',
    );

    expect(
      portrait?.getAttribute('loading'),
    ).toBe('lazy');

    expect(
      portrait?.getAttribute('decoding'),
    ).toBe('async');

    expect(
      portrait?.getAttribute('alt'),
    ).toBe('Portrait of Dhanush SN');

  });

  it('should provide a fallback when the portrait fails', () => {

    const portrait = element.querySelector<HTMLImageElement>(
      '.about-portrait',
    )!;

    portrait.dispatchEvent(
      new Event('error'),
    );

    fixture.detectChanges();

    expect(
      component.portraitUnavailable(),
    ).toBe(true);

    expect(

      element
        .querySelector('.about-portrait-frame')
        ?.classList.contains(
          'portrait-unavailable',
        ),

    ).toBe(true);

  });

  it('should register the About navigation section', () => {

    expect(

      navigation.scrollToSection('about'),

    ).toBe(true);

  });

  it('should unregister the About section on destruction', () => {

    fixture.destroy();

    expect(

      navigation.scrollToSection('about'),

    ).toBe(false);

  });

  it('should skip scroll reveal when reduced motion is preferred', () => {

    expect(observerSpy).not.toHaveBeenCalled();

  });

});