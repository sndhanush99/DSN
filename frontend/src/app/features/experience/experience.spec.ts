import { providePortfolioFixtures } from '../../core/api/portfolio.fixtures';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { provideRouter } from '@angular/router';
import { Experience } from './experience';
import { EXPERIENCE_GROUPS } from './data/experience.data';
import { PUBLIC_PROFILE, safeResumePath } from '../../core/content/public-profile';

describe('Experience', () => {
  beforeEach(async () => {
    vi.stubGlobal('matchMedia', vi.fn((media: string) => ({
      matches: true, media, onchange: null, addEventListener: vi.fn(),
      removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    })));
    await TestBed.configureTestingModule({ imports: [Experience], providers: [providePortfolioFixtures(), provideRouter([])] }).compileComponents();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('renders an accessible experience section', () => {
    const fixture = TestBed.createComponent(Experience);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('#experience')?.getAttribute('aria-labelledby')).toBe('experience-title');
    expect(root.querySelector('#experience-title')?.textContent).toContain('The journey');
  });
  it('renders only professional experience and links to education and certifications', () => {
    const fixture = TestBed.createComponent(Experience);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('app-timeline').length).toBe(EXPERIENCE_GROUPS.filter(group => group.id === 'professional').length);
    expect(root.textContent).toContain('Professional Experience');
    expect(root.querySelector('a[href="/education"]')).not.toBeNull();
    expect(root.querySelector('a[href="/certifications"]')).not.toBeNull();
    expect(root.querySelector('#timeline-education')).toBeNull();
    expect(root.querySelector('#timeline-certification')).toBeNull();
  });
  it('only renders a resume link when configured', () => {
    const fixture = TestBed.createComponent(Experience);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(!!root.querySelector('a[download]')).toBe(!!safeResumePath(PUBLIC_PROFILE.resumePath));
  });
});
