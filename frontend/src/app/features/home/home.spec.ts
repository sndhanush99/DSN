import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { provideRouter } from '@angular/router';

import { vi } from 'vitest';

import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: true,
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
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;

    fixture.detectChanges();

    await fixture.whenStable();
  });

  afterEach(() => {
    fixture?.destroy();
    vi.unstubAllGlobals();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the portfolio heading', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(
      compiled.querySelector('h1')?.textContent?.trim(),
    ).toBe('DSN.');
  });

  it('should display the portfolio subtitle', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(
      compiled.querySelector('h2')?.textContent?.trim(),
    ).toBe('Beyond the Code');
  });

  it('should expose an accessible section navigation target', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    const section = compiled.querySelector('#home');

    expect(section).not.toBeNull();

    expect(section?.getAttribute('tabindex'))
      .toBe('-1');

    expect(section?.getAttribute('aria-labelledby'))
      .toBe('home-heading');
  });
});