import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Header } from './header';

import {
  DESKTOP_NAVIGATION_ITEMS,
  CONTACT_NAVIGATION_ITEM,
  MOBILE_NAVIGATION_ITEMS,
} from '../../core/navigation/navigation.config';

describe('Header', () => {
  let fixture: ComponentFixture<Header>;
  let component: Header;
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
      imports: [Header],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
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

  it('should have the mobile menu closed initially', () => {
    expect(component.menuOpen()).toBe(false);
  });

  it('should open the mobile menu when toggled', () => {
    component.toggleMenu();

    expect(component.menuOpen()).toBe(true);
  });

  it('should close the mobile menu when toggled twice', () => {
    component.toggleMenu();
    component.toggleMenu();

    expect(component.menuOpen()).toBe(false);
  });

  it('should close the mobile menu explicitly', () => {
    component.openMenu();
    component.closeMenu();

    expect(component.menuOpen()).toBe(false);
  });

  it('should toggle the menu when the button is clicked', () => {
    const button = element.querySelector<HTMLButtonElement>(
      '.mobile-menu-toggle',
    )!;

    button.click();
    fixture.detectChanges();

    expect(component.menuOpen()).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');

    button.click();
    fixture.detectChanges();

    expect(component.menuOpen()).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('should use the centralized desktop navigation configuration', () => {
    expect(component.desktopNavItems).toBe(
      DESKTOP_NAVIGATION_ITEMS,
    );
  });

  it('should use the centralized mobile navigation configuration', () => {
    expect(component.mobileNavItems).toBe(
      MOBILE_NAVIGATION_ITEMS,
    );
  });

  it('should use the centralized contact navigation configuration', () => {
    expect(component.contactNavItem).toBe(
      CONTACT_NAVIGATION_ITEM,
    );
  });

  it('should return the mobile-specific contact label', () => {
    expect(
      component.getMobileLabel(CONTACT_NAVIGATION_ITEM!),
    ).toBe('Contact');
  });

  it('should fall back to the default navigation label', () => {
    const home = MOBILE_NAVIGATION_ITEMS.find(
      item => item.id === 'home',
    )!;

    expect(component.getMobileLabel(home)).toBe('Home');
  });

  it('should render the DSN brand link', () => {
    const brand = element.querySelector<HTMLAnchorElement>(
      '.header-brand',
    )!;

    expect(brand.textContent?.trim()).toBe('DSN.');
    expect(brand.getAttribute('href')).toBe('/');
    expect(brand.getAttribute('aria-label')).toBe('DSN Home');
  });

  it('should render the expected desktop navigation labels', () => {
    const labels = Array.from(
      element.querySelectorAll(
        '.desktop-navigation .nav-link',
      ),
    ).map(link => link.textContent?.trim());

    expect(labels).toEqual([
      'Home',
      'About',
      'Work',
    ]);
  });

  it('should keep unfinished desktop destinations disabled', () => {
    const disabled = element.querySelectorAll(
      '.desktop-navigation [aria-disabled="true"]',
    );

    expect(disabled.length).toBe(0);
  });

  it('should render the enabled contact CTA with its arrow icon', () => {

  const compiled = fixture.nativeElement as HTMLElement;

  const contact = compiled.querySelector(
    'a.contact-cta',
  );

  expect(contact).not.toBeNull();

  expect(
    contact?.getAttribute('href'),
  ).toBe('#contact');

  expect(
    contact?.getAttribute('aria-disabled'),
  ).not.toBe('true');

  expect(
    contact?.querySelector('.contact-arrow'),
  ).not.toBeNull();

});

  it('should render the expected mobile navigation labels', () => {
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

  it('should close the mobile menu when Escape is pressed', () => {
    component.openMenu();
    fixture.detectChanges();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );

    fixture.detectChanges();

    expect(component.menuOpen()).toBe(false);
  });

  it('should update mobile navigation visibility', () => {
    const mobileNav = element.querySelector<HTMLElement>(
      '#mobile-navigation',
    )!;

    expect(mobileNav.hidden).toBe(true);

    component.openMenu();
    fixture.detectChanges();

    expect(mobileNav.hidden).toBe(false);

    component.closeMenu();
    fixture.detectChanges();

    expect(mobileNav.hidden).toBe(true);
  });

  it('should lock body scrolling when the menu opens', () => {
    component.openMenu();

    expect(document.body.style.overflow).toBe('hidden');
  });

  it('should restore body scrolling when the menu closes', () => {
    const original = document.body.style.overflow;

    component.openMenu();
    component.closeMenu();

    expect(document.body.style.overflow).toBe(original);
  });

  it('should display the hamburger icon', () => {
    const lines = element.querySelectorAll('.hamburger-line');

    expect(lines.length).toBe(2);
  });

  it('should update the accessible menu button label', () => {
    const button = element.querySelector<HTMLButtonElement>(
      '.mobile-menu-toggle',
    )!;

    expect(button.getAttribute('aria-label')).toBe('Open menu');

    component.openMenu();
    fixture.detectChanges();

    expect(button.getAttribute('aria-label')).toBe('Close menu');
  });

  it('should apply the open class to the hamburger', () => {
    component.openMenu();
    fixture.detectChanges();

    const button = element.querySelector('.mobile-menu-toggle')!;

    expect(button.classList.contains('is-open')).toBe(true);
  });

  it('should render four mobile navigation rows', () => {
    expect(
      element.querySelectorAll('.mobile-nav-row').length,
    ).toBe(4);
  });

  it('should enable the Contact destination on mobile', () => {

  component.openMenu();

  fixture.detectChanges();

  const compiled = fixture.nativeElement as HTMLElement;

  expect(
    compiled.querySelectorAll(
      '.mobile-nav-link[aria-disabled="true"]',
    ).length,
  ).toBe(0);

  expect(
    compiled.querySelector(
      'a.mobile-nav-link[href$="#contact"]',
    ),
  ).not.toBeNull();

});

  it('should restore body scrolling on destruction', () => {
    const original = document.body.style.overflow;

    component.openMenu();
    fixture.destroy();

    expect(document.body.style.overflow).toBe(original);
  });

  // Additional accessibility regression tests

  it('should connect the menu button to the navigation panel', () => {
    const button = element.querySelector('.mobile-menu-toggle');

    expect(button?.getAttribute('aria-controls'))
      .toBe('mobile-navigation');

    expect(
      element.querySelector('#mobile-navigation'),
    ).not.toBeNull();
  });

  it('should make background content inert while the menu is open', () => {
    const main = document.createElement('main');
    document.body.appendChild(main);

    try {
      component.openMenu();

      expect(main.hasAttribute('inert')).toBe(true);

      component.closeMenu();

      expect(main.hasAttribute('inert')).toBe(false);
    } finally {
      component.closeMenu();
      main.remove();
    }
  });

  it('should preserve an existing inert attribute', () => {
    const main = document.createElement('main');

    main.setAttribute('inert', '');
    document.body.appendChild(main);

    try {
      component.openMenu();
      component.closeMenu();

      expect(main.hasAttribute('inert')).toBe(true);
    } finally {
      main.remove();
    }
  });

  it('should restore an existing body overflow value', () => {
    const original = document.body.style.overflow;

    try {
      document.body.style.overflow = 'auto';

      component.openMenu();
      component.closeMenu();

      expect(document.body.style.overflow).toBe('auto');
    } finally {
      component.closeMenu();
      document.body.style.overflow = original;
    }
  });
});