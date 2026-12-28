export interface PublicLink {
  readonly label: string;
  readonly url: string;
}

export interface PublicProfile {
  readonly email?: string;
  readonly socialLinks: readonly PublicLink[];
  readonly resumePath?: string;
}

export const PUBLIC_PROFILE: PublicProfile = {

  // Enable after confirming this is your public email.
   email: 'dhanushsn6@gmail.com',

  socialLinks: [

    {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/dhanush-sn',
    },

    {
      label: 'GitHub',
      url: 'https://github.com/sndhanush99',
    },

    {
      label: 'LeetCode',
      url: 'https://leetcode.com/u/5dYbWvEkIk/',
    },

  ],

  // Enable after adding your approved public resume.
   resumePath: '/assets/resume/dsn.pdf',

};

export function safeHttps(
  value?: string,
): string | null {

  if (!value) return null;

  try {

    const url = new URL(value);

    return url.protocol === 'https:' &&
      !url.username &&
      !url.password
        ? url.href
        : null;

  } catch {

    return null;

  }

}

export function approvedLinks(
  links: readonly PublicLink[],
): readonly PublicLink[] {

  return links.flatMap(link => {

    const url = safeHttps(link.url);

    return url
      ? [{ label: link.label, url }]
      : [];

  });

}

export function safeEmail(
  value?: string,
): string | null {

  return value &&
    value === value.trim() &&
    /^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)
      ? value
      : null;

}

export function safeResumePath(
  value?: string,
): string | null {

  return value &&
    /^\/assets\/resume\/[a-zA-Z0-9_-]+\.pdf$/.test(value)
      ? value
      : null;

}

export function emailDraftUrl(
  email: string | null,
  subject: string,
  body: string,
): string | null {

  const approved = safeEmail(email ?? undefined);

  return approved
    ? 'mailto:' +
        encodeURIComponent(approved).replace('%40', '@') +
        '?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(body)
    : null;

}