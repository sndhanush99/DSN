import { providePortfolioFixtures } from '../../core/api/portfolio.fixtures';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Home } from '../home/home';

describe('Homepage toolkit integration', () => {
  beforeEach(async () => {
    vi.stubGlobal('matchMedia', vi.fn((query: string) => ({
      matches: true, media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    })));
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [providePortfolioFixtures(), provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('retains About and Work and renders Toolkit after Work', async () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const about = root.querySelector('app-about');
    const work = root.querySelector('app-work');
    const toolkit = root.querySelector('app-toolkit');
    expect(about).not.toBeNull();
    expect(work).not.toBeNull();
    expect(toolkit).not.toBeNull();
    expect(work!.compareDocumentPosition(toolkit!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
