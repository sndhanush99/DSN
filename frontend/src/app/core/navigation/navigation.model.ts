/**
 * DSN — Beyond the Code
 * Shared navigation types and contracts.
 */

/**
 * Supported homepage section identifiers.
 */
export type SectionId =
  | 'home'
  | 'about'
  | 'work'
  | 'contact';

/**
 * Navigation presentation variants.
 */
export type NavigationVariant =
  | 'link'
  | 'cta';

/**
 * Represents a navigation item shared across
 * desktop and mobile navigation.
 */
export interface NavigationItem {
  readonly id: SectionId;
  readonly label: string;
  readonly mobileLabel?: string;
  readonly variant: NavigationVariant;
  readonly enabled: boolean;
}