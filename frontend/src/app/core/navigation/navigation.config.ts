
import type { NavigationItem } from './navigation.model';

/**
 * DSN — Beyond the Code
 * Centralized navigation configuration.
 *
 * Enable destinations only when their corresponding
 * homepage sections are available.
 */

export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  {
    id: 'home',
    label: 'Home',
    variant: 'link',
    enabled: true,
  },
  {
    id: 'about',
    label: 'About',
    variant: 'link',
    enabled: false,
  },
  {
    id: 'work',
    label: 'Work',
    variant: 'link',
    enabled: false,
  },
  {
    id: 'contact',
    label: "Let's talk",
    mobileLabel: 'Contact',
    variant: 'cta',
    enabled: false,
  },
];

/**
 * Standard desktop navigation links.
 */
export const DESKTOP_NAVIGATION_ITEMS:
  readonly NavigationItem[] =
    NAVIGATION_ITEMS.filter(
      item => item.variant === 'link'
    );

/**
 * Desktop contact call-to-action.
 */
export const CONTACT_NAVIGATION_ITEM =
  NAVIGATION_ITEMS.find(
    item => item.id === 'contact'
  );

/**
 * Mobile navigation includes all navigation items.
 */
export const MOBILE_NAVIGATION_ITEMS =
  NAVIGATION_ITEMS;
