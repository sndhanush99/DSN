import { providePortfolioFixtures } from '../../core/api/portfolio.fixtures';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Toolkit } from './toolkit';
import { TECHNOLOGY_CATEGORIES } from './data/technologies.data';

describe('Toolkit', () => {
  let fixture: ComponentFixture<Toolkit>;
  let root: HTMLElement;

  beforeEach(async () => {
    vi.stubGlobal('matchMedia', vi.fn((query: string) => ({
      matches: true, media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    })));
    await TestBed.configureTestingModule({ imports: [Toolkit], providers: [providePortfolioFixtures()] }).compileComponents();
    fixture = TestBed.createComponent(Toolkit);
    fixture.detectChanges();
    await fixture.whenStable();
    root = fixture.nativeElement;
  });

  afterEach(() => vi.unstubAllGlobals());

  it('creates', () => expect(fixture.componentInstance).toBeTruthy());
  it('renders the toolkit section', () => expect(root.querySelector('#toolkit')).not.toBeNull());
  it('renders its accessible heading', () => {
    expect(root.querySelector('section')?.getAttribute('aria-labelledby')).toBe('toolkit-title');
    expect(root.querySelector('#toolkit-title')?.textContent).toContain('Tools behind');
  });
  it('renders all seven groups', () => expect(root.querySelectorAll('app-technology-card').length).toBe(7));
  it('uses the configured category order', () => {
    const titles = Array.from(root.querySelectorAll('h3'), heading => heading.textContent?.trim());
    expect(titles).toEqual(TECHNOLOGY_CATEGORIES.map(category => category.title));
  });
  it('renders a wide bento cell for each configured wide category', () => {
    expect(root.querySelectorAll('.toolkit-cell.wide').length).toBe(TECHNOLOGY_CATEGORIES.filter(category => category.wide).length);
  });
  it('renders the content with reduced motion enabled', () => expect(root.textContent).toContain('Angular'));
  it('removes the motion listener on destruction', () => {
    const media = vi.mocked(window.matchMedia).mock.results[0]?.value as MediaQueryList | undefined;
    fixture.destroy();
    expect(media?.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });
});
