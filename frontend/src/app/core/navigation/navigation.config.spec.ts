
import { describe, it, expect } from 'vitest';

import {
  NAVIGATION_ITEMS,
  DESKTOP_NAVIGATION_ITEMS,
  MOBILE_NAVIGATION_ITEMS,
  CONTACT_NAVIGATION_ITEM,
} from './navigation.config';

describe('Navigation Configuration', () => {

  it('should contain four navigation items', () => {
    expect(NAVIGATION_ITEMS).toHaveLength(4);
  });

  it('should contain the expected section identifiers in order', () => {
    const ids = NAVIGATION_ITEMS.map(item => item.id);

    expect(ids).toEqual([
      'home',
      'about',
      'work',
      'contact',
    ]);
  });

  it('should have unique section identifiers', () => {
    const ids = NAVIGATION_ITEMS.map(item => item.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('should contain three standard desktop navigation links', () => {
    expect(DESKTOP_NAVIGATION_ITEMS).toHaveLength(3);

    expect(
      DESKTOP_NAVIGATION_ITEMS.every(
        item => item.variant === 'link'
      )
    ).toBe(true);
  });

  it('should contain the expected desktop navigation labels', () => {
    const labels = DESKTOP_NAVIGATION_ITEMS.map(
      item => item.label
    );

    expect(labels).toEqual([
      'Home',
      'About',
      'Work',
    ]);
  });

  it('should define the contact call-to-action', () => {
    expect(CONTACT_NAVIGATION_ITEM).toMatchObject({
      id: 'contact',
      label: "Let's talk",
      mobileLabel: 'Contact',
      variant: 'cta',
      enabled: false,
    });
  });

  it('should include all navigation items in the mobile menu', () => {
    expect(MOBILE_NAVIGATION_ITEMS).toEqual(
      NAVIGATION_ITEMS
    );
  });

  it('should enable Home, About and Work destinations', () => {
    const enabledItems = NAVIGATION_ITEMS
      .filter(item => item.enabled)
      .map(item => item.id);

    expect(enabledItems).toEqual(['home', 'about', 'work']);
  });

  it('should define exactly one call-to-action', () => {
    const ctaItems = NAVIGATION_ITEMS.filter(
      item => item.variant === 'cta'
    );

    expect(ctaItems).toHaveLength(1);
  });

});
