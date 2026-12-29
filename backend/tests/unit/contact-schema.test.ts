import { describe, expect, it } from 'vitest';
import { contactRequestSchema } from '../../src/modules/contact/contact.schema.js';

const valid = { name: 'Visitor', email: 'visitor@example.com', message: 'Hello DSN' };

describe('Contact schema', () => {
  it('accepts the existing form fields and trims whitespace', () => {
    expect(contactRequestSchema.parse({ ...valid, name: ' Visitor ', message: ' Hello DSN ' })).toEqual(valid);
  });
  it('accepts an empty optional honeypot', () => {
    expect(contactRequestSchema.safeParse({ ...valid, website: '' }).success).toBe(true);
  });
  it('rejects nonempty honeypots', () => {
    expect(contactRequestSchema.safeParse({ ...valid, website: 'spam' }).success).toBe(false);
  });
  it('rejects unknown fields that could override delivery settings', () => {
    expect(contactRequestSchema.safeParse({ ...valid, to: 'someone@example.com' }).success).toBe(false);
  });
  it('rejects invalid emails and blank fields', () => {
    for (const input of [{ ...valid, email: 'invalid' }, { ...valid, name: ' ' }, { ...valid, message: '' }]) {
      expect(contactRequestSchema.safeParse(input).success).toBe(false);
    }
  });
  it('rejects excessive length and unsafe control characters', () => {
    for (const input of [
      { ...valid, name: 'a'.repeat(101) }, { ...valid, message: 'a'.repeat(1501) },
      { ...valid, name: 'Visitor\r\nHeader' }, { ...valid, message: 'Hello\0DSN' },
      { ...valid, email: `${'a'.repeat(250)}@example.com` }
    ]) {
      expect(contactRequestSchema.safeParse(input).success).toBe(false);
    }
  });
});
