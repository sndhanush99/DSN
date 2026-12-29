import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { createConfiguredProvider, ResendContactProvider } from '../../src/modules/contact/contact.provider.js';

const enabled = {
  NODE_ENV: 'test', CONTACT_ENABLED: 'true',
  CONTACT_FROM_EMAIL: 'onboarding@resend.dev', CONTACT_TO_EMAIL: 'owner@example.com',
  CONTACT_API_KEY: 're_test_placeholder'
};

describe('Contact and Swagger configuration', () => {
  it('keeps contact disabled and docs enabled in development by default', () => {
    const config = parseEnv({});
    expect(config.CONTACT_ENABLED).toBe(false);
    expect(config.SWAGGER_ENABLED).toBe(true);
    expect(createConfiguredProvider(config)).toBeUndefined();
  });
  it('accepts blank provider settings while contact is disabled', () => {
    expect(parseEnv({ CONTACT_FROM_EMAIL: '', CONTACT_TO_EMAIL: '', CONTACT_API_KEY: '' }).CONTACT_ENABLED).toBe(false);
  });
  it('requires provider settings when contact is enabled and does not leak their values', () => {
    expect(() => parseEnv({ CONTACT_ENABLED: 'true', CONTACT_API_KEY: 're_do_not_expose' })).toThrow(/CONTACT_FROM_EMAIL/);
    try { parseEnv({ CONTACT_ENABLED: 'true', CONTACT_TO_EMAIL: 'sensitive-invalid-address' }); }
    catch (error) { expect(String(error)).not.toContain('sensitive-invalid-address'); }
  });
  it('allows an eligible test configuration and constructs a provider without sending', () => {
    expect(createConfiguredProvider(parseEnv(enabled))).toBeInstanceOf(ResendContactProvider);
  });
  it('rejects the development sender in production when enabled', () => {
    expect(() => parseEnv({ ...enabled, NODE_ENV: 'production' })).toThrow(/CONTACT_FROM_EMAIL/);
  });
  it('disables Swagger in production by default and allows explicit override', () => {
    expect(parseEnv({ NODE_ENV: 'production' }).SWAGGER_ENABLED).toBe(false);
    expect(parseEnv({ NODE_ENV: 'production', SWAGGER_ENABLED: 'true' }).SWAGGER_ENABLED).toBe(true);
  });
  it('rejects invalid flags, provider, timeouts and rate limits', () => {
    for (const env of [{ CONTACT_ENABLED: 'yes' }, { SWAGGER_ENABLED: 'yes' }, { CONTACT_PROVIDER: 'other' },
      { CONTACT_TIMEOUT_MS: '0' }, { CONTACT_RATE_LIMIT_MAX: '1000' }]) {
      expect(() => parseEnv(env)).toThrow();
    }
  });
});
