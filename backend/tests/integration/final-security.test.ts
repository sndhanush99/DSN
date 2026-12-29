import { Writable } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/config/logger.js';
import type { ContactProvider } from '../../src/modules/contact/contact.provider.js';

const endpoint = '/api/v1/contact';
const input = { name: 'Test visitor', email: 'visitor@example.com', message: 'Test enquiry' };
const enabled = {
  NODE_ENV: 'test', LOG_LEVEL: 'silent', CONTACT_ENABLED: 'true',
  CONTACT_FROM_EMAIL: 'onboarding@resend.dev',
  CONTACT_TO_EMAIL: 'owner@example.com', CONTACT_API_KEY: 're_mock_key'
};

function disabledApp() {
  return createApp(parseEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }));
}

describe('Final API security regression', () => {
  it('allows the explicitly configured local Swagger origin, without enabling delivery', async () => {
    const app = createApp(parseEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent',
      CORS_ORIGINS: 'http://localhost:4200,http://localhost:3000' }));
    const response = await request(app).post(endpoint)
      .set('Origin', 'http://localhost:3000').send(input);
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('CONTACT_DISABLED');
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('wires the configured Resend adapter through the application without a real network call', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(
      JSON.stringify({ id: 'configured-provider-id' }), { status: 200 }
    ));
    vi.stubGlobal('fetch', fetcher);
    try {
      const app = createApp(parseEnv(enabled));
      const response = await request(app).post(endpoint).send(input);
      expect(response.status).toBe(202);
      expect(response.body.data).toEqual({ status: 'accepted', messageId: 'configured-provider-id' });
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(fetcher.mock.calls[0]?.[0]).toBe('https://api.resend.com/emails');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('fails response validation rather than claiming acceptance with an invalid provider ID', async () => {
    const config = parseEnv(enabled);
    const send = vi.fn<ContactProvider['send']>().mockResolvedValue({ id: '' });
    const app = createApp(config, createLogger(config), { send });
    const response = await request(app).post(endpoint).send(input);
    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    expect(response.body.data).toBeUndefined();
  });

  it('sanitizes unexpected errors in both responses and structured request logs', async () => {
    const chunks: string[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) { chunks.push(chunk.toString()); callback(); }
    });
    const config = parseEnv({ ...enabled, LOG_LEVEL: 'info' });
    const send = vi.fn<ContactProvider['send']>().mockRejectedValue(new Error('private-provider-diagnostic'));
    const app = createApp(config, createLogger(config, stream), { send });
    const response = await request(app).post(endpoint).send(input);
    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    const logs = chunks.join('');
    expect(logs).toContain(response.body.requestId);
    expect(logs).toContain('INTERNAL_ERROR');
    for (const value of [input.name, input.email, input.message, 'private-provider-diagnostic', enabled.CONTACT_API_KEY]) {
      expect(logs).not.toContain(value);
      expect(JSON.stringify(response.body)).not.toContain(value);
    }
  });

  it('rejects a real HTTP JSON request with an unsupported charset', async () => {
    const response = await request(disabledApp()).post(endpoint)
      .set('Content-Type', 'application/json; charset=us-ascii')
      .send(JSON.stringify(input));
    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('rejects a real HTTP request with an unsupported content encoding', async () => {
    const response = await request(disabledApp()).post(endpoint)
      .set('Content-Type', 'application/json')
      .set('Content-Encoding', 'unsupported-test-encoding')
      .send(JSON.stringify(input));
    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });
});
