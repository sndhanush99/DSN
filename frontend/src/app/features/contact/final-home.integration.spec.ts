import { providePortfolioFixtures } from '../../core/api/portfolio.fixtures';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Home } from '../home/home';
import { NavigationService } from '../../core/navigation/navigation.service';

describe('Final homepage integration', () => {
  beforeEach(async () => {
    vi.stubGlobal('matchMedia', vi.fn((media: string) => ({
      matches: true, media, onchange: null, addEventListener: vi.fn(),
      removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    })));
    await TestBed.configureTestingModule({imports:[Home],providers:[providePortfolioFixtures(), provideRouter([])]}).compileComponents();
  });
  afterEach(() => vi.unstubAllGlobals());
  it('retains earlier sections and enables Contact', async () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('app-about')).not.toBeNull();
    expect(root.querySelector('app-work')).not.toBeNull();
    const toolkit = root.querySelector('app-toolkit')!;
    const experience = root.querySelector('app-experience')!;
    const contact = root.querySelector('app-contact')!;
    expect(toolkit).not.toBeNull();
    expect(experience).not.toBeNull();
    expect(contact).not.toBeNull();
    expect(toolkit.compareDocumentPosition(experience) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(experience.compareDocumentPosition(contact) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(TestBed.inject(NavigationService).isEnabled('contact')).toBe(true);
  });
});
