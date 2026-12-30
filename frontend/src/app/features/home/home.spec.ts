import { providePortfolioFixtures } from '../../core/api/portfolio.fixtures';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Home } from './home';

import {
  NavigationService,
} from '../../core/navigation/navigation.service';

describe('Home', () => {

  let component: Home;
  let fixture: ComponentFixture<Home>;
  let element: HTMLElement;
  let navigation: NavigationService;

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

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        providePortfolioFixtures(),
        provideRouter([]),
      ],
    }).compileComponents();

    navigation = TestBed.inject(NavigationService);

    fixture = TestBed.createComponent(Home);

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

  it('should create the home component', () => {

    expect(component).toBeTruthy();

  });

  it('should display the approved cinematic heading', () => {

    const heading = Array.from(
      element.querySelectorAll('h1 span'),
    )
      .map(span => span.textContent?.trim())
      .join(' ');

    expect(heading).toBe('Beyond The Code.');

  });

  it('should display the professional identity', () => {

    const identity = element
      .querySelector('.hero-identity')
      ?.textContent;

    expect(identity).toContain('Software Developer');

    expect(identity).toContain('Photographer');

    expect(identity).toContain('Video Editor');

  });

  it('should expose an accessible Home navigation target', () => {

    const section = element.querySelector('#home');

    expect(section).not.toBeNull();

    expect(
      section?.getAttribute('tabindex'),
    ).toBe('-1');

    expect(
      section?.getAttribute('aria-labelledby'),
    ).toBe('home-heading');

  });

  it('should provide a responsive mobile portrait', () => {

    const source = element.querySelector(
      'picture source',
    );

    expect(
      source?.getAttribute('media'),
    ).toBe('(max-width: 767px)');

    expect(
      source?.getAttribute('srcset'),
    ).toBe('/assets/images/hero/hero-mobile.webp');

  });

  it('should prioritize loading the hero portrait', () => {

    const image = element.querySelector(
      '.hero-portrait',
    );

    expect(
      image?.getAttribute('loading'),
    ).toBe('eager');

    expect(
      image?.getAttribute('fetchpriority'),
    ).toBe('high');

  });

  it('should provide intrinsic image dimensions', () => {

    const image = element.querySelector(
      '.hero-portrait',
    );

    expect(
      image?.getAttribute('width'),
    ).toBe('1920');

    expect(
      image?.getAttribute('height'),
    ).toBe('1080');

  });

  it('should mark the background portrait as decorative', () => {

    const image = element.querySelector(
      '.hero-portrait',
    );

    expect(
      image?.getAttribute('alt'),
    ).toBe('');

  });

it('should enable both Work and Contact CTAs', () => {

  const compiled = fixture.nativeElement as HTMLElement;

  const hero = compiled.querySelector('#home');

  expect(hero).not.toBeNull();

  const workLink = hero?.querySelector(
    'a[href$="#work"]',
  );

  const contactLink = hero?.querySelector(
    'a[href$="#contact"]',
  );

  expect(workLink).not.toBeNull();

  expect(contactLink).not.toBeNull();

  expect(
    workLink?.getAttribute('aria-disabled'),
  ).not.toBe('true');

  expect(
    contactLink?.getAttribute('aria-disabled'),
  ).not.toBe('true');

});

  it('should render scroll navigation to the About section', () => {

    expect(
      element.querySelector('a.hero-scroll-link[href="#about"]'),
    ).not.toBeNull();

  });

  it('should provide a fallback when the portrait fails to load', () => {

    const image = element.querySelector<HTMLImageElement>(
      '.hero-portrait',
    )!;

    image.dispatchEvent(new Event('error'));

    fixture.detectChanges();

    expect(
      component.portraitUnavailable(),
    ).toBe(true);

    expect(
      element
        .querySelector('#home')
        ?.classList.contains('portrait-unavailable'),
    ).toBe(true);

  });

  it('should delegate enabled CTA navigation to the navigation service', async () => {

  fixture.destroy();

  vi.spyOn(
    navigation,
    'isEnabled',
  ).mockImplementation(id => {

    return id === 'home' || id === 'work';

  });

  const navigate = vi.spyOn(
    navigation,
    'navigate',
  ).mockImplementation(event => {

    event.preventDefault();

    return true;

  });

  fixture = TestBed.createComponent(Home);

  component = fixture.componentInstance;

  element = fixture.nativeElement as HTMLElement;

  fixture.detectChanges();

  await fixture.whenStable();

  const workLink = element.querySelector<HTMLAnchorElement>(
    'a[href="#work"]',
  )!;

  expect(workLink).not.toBeNull();

  workLink.click();

  expect(navigate).toHaveBeenCalledWith(
    expect.anything(),
    'work',
  );

});

  it('should disable pointer effects when reduced motion is preferred', () => {

    const section = element.querySelector('#home');

    expect(
      section?.classList.contains(
        'hero-parallax-enabled',
      ),
    ).toBe(false);

  });

  it('should unregister the Home section during destruction', () => {

    fixture.destroy();

    expect(
      navigation.scrollToSection('home'),
    ).toBe(false);

  });

});