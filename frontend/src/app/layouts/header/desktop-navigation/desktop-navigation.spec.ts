import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { DesktopNavigation } from './desktop-navigation';

import { NavigationService } from '../../../core/navigation/navigation.service';

describe('DesktopNavigation', () => {
  let fixture: ComponentFixture<DesktopNavigation>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DesktopNavigation],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(DesktopNavigation);
    element = fixture.nativeElement as HTMLElement;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the three desktop navigation labels', () => {
    const labels = Array.from(
      element.querySelectorAll('.desktop-navigation .nav-link'),
    ).map(link => link.textContent?.trim());

    expect(labels).toEqual([
      'Home',
      'About',
      'Work',
    ]);
  });

  it('should expose Home as the active section', () => {
    const active = element.querySelector(
      '.nav-link-active',
    );

    expect(active?.textContent?.trim()).toBe('Home');

    expect(active?.getAttribute('aria-current'))
      .toBe('location');
  });

 it('should create links for all implemented destinations', () => {
    expect(
      element.querySelectorAll('.desktop-navigation a').length,
    ).toBe(3);

    expect(
      element.querySelectorAll(
        '.desktop-navigation [aria-disabled="true"]',
      ).length,
    ).toBe(0);

    const contactLink = element.querySelector(
  'a.contact-cta',
);

expect(contactLink).not.toBeNull();

expect(
  contactLink?.getAttribute('href'),
).toBe('#contact');

expect(
  contactLink?.getAttribute('aria-disabled'),
).not.toBe('true');
  });

  it('should delegate Home navigation to the navigation service', () => {
    const service = TestBed.inject(NavigationService);

    const spy = vi.spyOn(
      service,
      'navigate',
    ).mockImplementation(event => {
      event.preventDefault();
      return true;
    });

    const home = element.querySelector<HTMLAnchorElement>(
      'a.nav-link',
    )!;

    home.click();

    expect(spy).toHaveBeenCalledWith(
      expect.anything(),
      'home',
    );

    spy.mockRestore();
  });
});