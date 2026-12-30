import { describe, expect, it, vi, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { parseEnv } from '../../src/config/env.js';
import { createHostedRateLimiter } from '../../src/middleware/rate-limit.js';

const token = 'a'.repeat(64);
const config = parseEnv({
  NODE_ENV: 'production', DEPLOYMENT_TARGET: 'vercel', PORTFOLIO_DATA_SOURCE: 'supabase',
  SUPABASE_URL: 'https://test-project.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  QUOTA_TOKEN: token, CORS_ORIGINS: 'https://dsn-test.vercel.app',
});
function app(fetcher: typeof fetch) {
  const instance = express();
  instance.set('trust proxy', false);
  instance.use((_req, res, next) => { res.setHeader('X-Request-Id', randomUUID()); next(); });
  instance.use(createHostedRateLimiter(config, fetcher));
  instance.get('/api/v1/profile', (_req, res) => { res.json({ ok: true }); });
  return instance;
}
afterEach(() => vi.restoreAllMocks());

describe('Vercel shared quota', () => {
  it('fails closed without the trusted platform IP header', async () => {
    const f = vi.fn<typeof fetch>();
    await request(app(f)).get('/api/v1/profile').set('X-Forwarded-For', '8.8.8.8').expect(503);
    expect(f).not.toHaveBeenCalled();
  });
  it('rejects ambiguous forwarded addresses', async () => {
    const f = vi.fn<typeof fetch>();
    await request(app(f)).get('/api/v1/profile').set('X-Vercel-Forwarded-For', '8.8.8.8, 1.1.1.1').expect(503);
    expect(f).not.toHaveBeenCalled();
  });
  it('uses the same shared peer identity across instances and respects retry-after', async () => {
    const f = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ allowed: true, retry_after: 0 }))
      .mockResolvedValueOnce(Response.json({ allowed: false, retry_after: 61 }));
    await request(app(f)).get('/api/v1/profile').set('X-Vercel-Forwarded-For', '8.8.8.8').expect(200);
    const response = await request(app(f)).get('/api/v1/profile')
      .set('X-Vercel-Forwarded-For', '8.8.8.8').set('X-Forwarded-For', '1.1.1.1').expect(429);
    expect(response.headers['retry-after']).toBe('61');
    const payloads = f.mock.calls.map(call => JSON.parse(String(call[1]?.body)));
    expect(payloads[0].p_peer).toMatch(/^[a-f0-9]{64}$/);
    expect(payloads[0].p_peer).toBe(payloads[1].p_peer);
    expect(response.text).not.toContain(token);
  });
  it.each([403, 500])('fails closed on quota backend failure %i', async status => {
    const f = vi.fn<typeof fetch>().mockResolvedValue(new Response('private diagnostic', { status }));
    const response = await request(app(f)).get('/api/v1/profile').set('X-Vercel-Forwarded-For', '8.8.8.8').expect(503);
    expect(response.text).not.toContain('private diagnostic');
  });
  it('disallows unsafe hosted settings', () => {
    expect(() => parseEnv({ NODE_ENV: 'production', DEPLOYMENT_TARGET: 'vercel' })).toThrow();
  });
});
