import {

  NAVIGATION_ITEMS,

  DESKTOP_NAVIGATION_ITEMS,

  MOBILE_NAVIGATION_ITEMS,

  CONTACT_NAVIGATION_ITEM,

} from './navigation.config';

describe('Navigation configuration', () => {

  it('should provide four navigation destinations', () => {

    expect(NAVIGATION_ITEMS.length).toBe(4);

  });

  it('should preserve the navigation order', () => {

    expect(

      NAVIGATION_ITEMS.map(item => item.id),

    ).toEqual([

      'home',

      'about',

      'work',

      'contact',

    ]);

  });

  it('should provide unique navigation IDs', () => {

    const ids = NAVIGATION_ITEMS.map(
      item => item.id,
    );

    expect(

      new Set(ids).size,

    ).toBe(ids.length);

  });

  it('should provide three desktop navigation links', () => {

    expect(
      DESKTOP_NAVIGATION_ITEMS.length,
    ).toBe(3);

  });

  it('should provide the approved desktop navigation labels', () => {

    expect(

      DESKTOP_NAVIGATION_ITEMS.map(
        item => item.label,
      ),

    ).toEqual([

      'Home',

      'About',

      'Work',

    ]);

  });

  it('should provide the Contact CTA', () => {

    expect(

      CONTACT_NAVIGATION_ITEM,

    ).toMatchObject({

      id: 'contact',

      label: "Let's talk",

      mobileLabel: 'Contact',

      variant: 'cta',

      enabled: false,

    });

  });

  it('should provide the complete mobile navigation configuration', () => {

    expect(

      MOBILE_NAVIGATION_ITEMS,

    ).toEqual(NAVIGATION_ITEMS);

  });

  it('should enable only implemented navigation destinations', () => {

    const enabled = NAVIGATION_ITEMS

      .filter(item => item.enabled)

      .map(item => item.id);

    expect(enabled).toEqual([

      'home',

      'about',
      'work',

    ]);

  });

  it('should provide exactly one CTA destination', () => {

    const ctas = NAVIGATION_ITEMS.filter(

      item => item.variant === 'cta',

    );

    expect(ctas.length).toBe(1);

  });

});