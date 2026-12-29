import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';

describe('Environment configuration', () => {
  it('provides safe defaults', () => {
    const config = parseEnv({});

    expect(config.PORT).toBe(3000);
    expect(config.NODE_ENV).toBe('development');
    expect(config.JSON_BODY_LIMIT).toBe('16kb');
    expect(config.CORS_ORIGINS).toEqual(['http://localhost:4200']);
  });

  it('accepts multiple approved origins', () => {
    const config = parseEnv({
      CORS_ORIGINS: 'http://localhost:4200, https://example.com'
    });

    expect(config.CORS_ORIGINS).toEqual([
      'http://localhost:4200',
      'https://example.com'
    ]);
  });

  it('rejects invalid ports', () => {
    expect(() => parseEnv({ PORT: 'invalid' })).toThrow();
    expect(() => parseEnv({ PORT: '70000' })).toThrow();
  });

  it('rejects wildcard and non-HTTP origins', () => {
    expect(() => parseEnv({ CORS_ORIGINS: '*' })).toThrow();
    expect(() => parseEnv({
      CORS_ORIGINS: 'ftp://example.com'
    })).toThrow();
  });

  it('rejects invalid rate limits', () => {
    expect(() => parseEnv({ RATE_LIMIT_MAX: '0' })).toThrow();
  });

  it('rejects oversized configured body limits', () => {
    expect(() => parseEnv({
      JSON_BODY_LIMIT: '100mb'
    })).toThrow();
  });
});