import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { provideRouter } from '@angular/router';

import { vi } from 'vitest';

import { MobileNavigation } from './mobile-navigation';

import { NavigationService } from '../../../core/navigation/navigation.service';

describe('MobileNavigation', () => {
  let fixture: ComponentFixture<MobileNavigation>;
  let component: MobileNavigation;
  let element: HTMLElement;

  beforeEach(async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('prefers-reduced-motion: reduce'),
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
      imports: [MobileNavigation],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(MobileNavigation);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;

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

  it('should hide navigation initially', () => {
    const nav = element.querySelector<HTMLElement>(
      '#mobile-navigation',
    )!;

    expect(nav.hidden).toBe(true);
  });

  it('should display navigation when opened', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    const nav = element.querySelector<HTMLElement>(
      '#mobile-navigation',
    )!;

    expect(nav.hidden).toBe(false);
  });

  it('should render the mobile navigation labels', () => {
    const labels = Array.from(
      element.querySelectorAll('.mobile-nav-link'),
    ).map(link => link.textContent?.trim());

    expect(labels).toEqual([
      'Home',
      'About',
      'Work',
      'Contact',
    ]);
  });

  it("should have no disabled mobile destinations once Contact is available", () => {
    expect(
      element.querySelectorAll(
        '.mobile-nav-link[aria-disabled="true"]',
      ).length,
    ).toBe(0);
  });

  it('should mark Home as the current location', () => {
    const active = element.querySelector(
      '.mobile-nav-link-active',
    );

    expect(active?.textContent?.trim()).toBe('Home');

    expect(active?.getAttribute('aria-current'))
      .toBe('location');
  });

  it('should emit a close request after a successful navigation click', () => {
    const service = TestBed.inject(NavigationService);

    const navigate = vi.spyOn(
      service,
      'navigate',
    ).mockImplementation(event => {
      event.preventDefault();
      return true;
    });

    const close = vi.fn();

    component.closeRequested.subscribe(close);

    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    const home = element.querySelector<HTMLAnchorElement>(
      'a.mobile-nav-link',
    )!;

    home.click();

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);

    navigate.mockRestore();
  });

  it('should not close when navigation is not handled', () => {
    const service = TestBed.inject(NavigationService);

    const navigate = vi.spyOn(
      service,
      'navigate',
    ).mockImplementation(event => {
      event.preventDefault();
      return false;
    });

    const close = vi.fn();

    component.closeRequested.subscribe(close);

    const home = element.querySelector<HTMLAnchorElement>(
      'a.mobile-nav-link',
    )!;

    home.click();

    expect(close).not.toHaveBeenCalled();

    navigate.mockRestore();
  });
});