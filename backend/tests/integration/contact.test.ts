import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { Writable } from 'node:stream';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/config/logger.js';
import { AppError } from '../../src/utils/app-error.js';
import type { ContactProvider } from '../../src/modules/contact/contact.provider.js';

const endpoint = '/api/v1/contact';
const valid = { name: 'Visitor', email: 'visitor@example.com', message: 'Hello DSN' };
const base = { NODE_ENV: 'test', LOG_LEVEL: 'silent', CONTACT_ENABLED: 'true',
  CONTACT_FROM_EMAIL: 'onboarding@resend.dev', CONTACT_TO_EMAIL: 'owner@example.com', CONTACT_API_KEY: 're_mock_key' };

function makeApp(overrides: Record<string, unknown> = {}) {
  const config = parseEnv({ ...base, ...overrides });
  const send = vi.fn<ContactProvider['send']>().mockResolvedValue({ id: 'mock-provider-id' });
  return { app: createApp(config, createLogger(config), { send }), send };
}

describe('Contact endpoint (no real emails)', () => {
  it('reports 202 only after provider acceptance', async () => {
    const { app, send } = makeApp();
    const response = await request(app).post(endpoint).send(valid);
    expect(response.status).toBe(202);
    expect(response.body).toEqual({ success: true, data: { status: 'accepted', messageId: 'mock-provider-id' },
      requestId: response.headers['x-request-id'] });
    expect(send).toHaveBeenCalledWith(valid);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('returns 503 when disabled, even with a provider injected', async () => {
    const { app, send } = makeApp({ CONTACT_ENABLED: 'false' });
    const response = await request(app).post(endpoint).send(valid);
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('CONTACT_DISABLED');
    expect(send).not.toHaveBeenCalled();
  });
  it('rejects invalid input and sends nothing', async () => {
    const { app, send } = makeApp();
    const response = await request(app).post(endpoint).send({ ...valid, email: 'invalid' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(send).not.toHaveBeenCalled();
  });
  it('rejects injected delivery fields', async () => {
    const { app, send } = makeApp();
    const response = await request(app).post(endpoint).send({ ...valid, to: 'other@example.com' });
    expect(response.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
  it('rejects a filled honeypot without faking success', async () => {
    const { app, send } = makeApp();
    const response = await request(app).post(endpoint).send({ ...valid, website: 'bot' });
    expect(response.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
  it('discards the empty honeypot before calling the provider', async () => {
    const { app, send } = makeApp();
    await request(app).post(endpoint).send({ ...valid, website: '' }).expect(202);
    expect(send).toHaveBeenCalledWith(valid);
  });
  it('rejects unsupported content types', async () => {
    const { app, send } = makeApp();
    const response = await request(app).post(endpoint).set('Content-Type', 'text/plain').send('Hello');
    expect(response.status).toBe(415);
    expect(send).not.toHaveBeenCalled();
  });
  it('rejects query parameters', async () => {
    const { app, send } = makeApp();
    await request(app).post(`${endpoint}?unexpected=true`).send(valid).expect(400);
    expect(send).not.toHaveBeenCalled();
  });
  it('enforces contact rate limits independently of the global limit', async () => {
    const { app, send } = makeApp({ CONTACT_RATE_LIMIT_MAX: '2' });
    await request(app).post(endpoint).send(valid).expect(202);
    await request(app).post(endpoint).send(valid).expect(202);
    const response = await request(app).post(endpoint).send(valid);
    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('CONTACT_RATE_LIMIT_EXCEEDED');
    expect(send).toHaveBeenCalledTimes(2);
    await request(app).get('/health').expect(200);
  });
  it('applies existing origin and body-size protection before sending', async () => {
    const { app, send } = makeApp();
    await request(app).post(endpoint).set('Origin', 'https://unapproved.example').send(valid).expect(403);
    await request(app).post(endpoint).send({ ...valid, message: 'a'.repeat(17000) }).expect(413);
    expect(send).not.toHaveBeenCalled();
  });
  it('returns errors rather than claiming delivery after provider failure', async () => {
    const { app, send } = makeApp();
    send.mockRejectedValue(new AppError(502, 'CONTACT_PROVIDER_ERROR', 'Email provider rejected the request'));
    const response = await request(app).post(endpoint).send(valid);
    expect(response.status).toBe(502);
    expect(response.body.success).toBe(false);
  });
  it('does not log submitted names, emails, messages or API keys', async () => {
    const chunks: string[] = [];
    const stream = new Writable({ write(chunk, _encoding, callback) { chunks.push(chunk.toString()); callback(); } });
    const config = parseEnv({ ...base, LOG_LEVEL: 'info' });
    const send = vi.fn<ContactProvider['send']>().mockResolvedValue({ id: 'mock-provider-id' });
    const app = createApp(config, createLogger(config, stream), { send });
    await request(app).post(endpoint).send(valid).expect(202);
    const logs = chunks.join('');
    expect(logs).toContain('requestId');
    for (const sensitive of [valid.name, valid.email, valid.message, base.CONTACT_API_KEY]) {
      expect(logs).not.toContain(sensitive);
    }
  });
});
