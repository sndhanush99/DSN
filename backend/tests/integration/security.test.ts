import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { Writable } from 'node:stream';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/config/logger.js';

function makeApp(overrides: Record<string, unknown> = {}) {
  return createApp(parseEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    ...overrides
  }));
}

describe('Backend security', () => {
  it('applies security headers', async () => {
    const response = await request(makeApp()).get('/health');

    expect(response.headers['x-content-type-options'])
      .toBe('nosniff');

    expect(response.headers['x-frame-options']).toBeDefined();
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('allows approved origins', async () => {
    const response = await request(makeApp())
      .get('/health')
      .set('Origin', 'http://localhost:4200');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin'])
      .toBe('http://localhost:4200');
  });

  it('rejects unapproved origins', async () => {
    const response = await request(makeApp())
      .get('/health')
      .set('Origin', 'https://unapproved.example');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  });

  it('handles approved CORS preflight requests', async () => {
    const response = await request(makeApp())
      .options('/health')
      .set('Origin', 'http://localhost:4200')
      .set('Access-Control-Request-Method', 'GET');

    expect(response.status).toBe(204);
  });

  it('enforces the request rate limit', async () => {
    const app = makeApp({ RATE_LIMIT_MAX: '2' });

    await request(app).get('/health').expect(200);
    await request(app).get('/health').expect(200);

    const response = await request(app).get('/health');

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('does not let untrusted forwarded headers evade the global rate limit', async () => {
    const app = makeApp({ RATE_LIMIT_MAX: '2' });

    await request(app).get('/health')
      .set('X-Forwarded-For', '192.0.2.10').expect(200);
    await request(app).get('/health')
      .set('Forwarded', 'for=192.0.2.11').expect(200);
    const response = await request(app).get('/health')
      .set('X-Forwarded-For', '192.0.2.12')
      .set('Forwarded', 'for=192.0.2.13');
    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('does not let untrusted forwarded headers evade the chat rate limit', async () => {
    const app = makeApp({ RATE_LIMIT_MAX: '100', AI_RATE_LIMIT_MAX: '1', AI_ENABLED: 'true' });

    // A deliberately unsupported content type exercises the limiter without
    // making a Gemini, Supabase or AI-service request.
    await request(app).post('/api/v1/chat')
      .set('X-Forwarded-For', '192.0.2.10')
      .set('Content-Type', 'text/plain').send('test').expect(415);
    const response = await request(app).post('/api/v1/chat')
      .set('X-Forwarded-For', '192.0.2.11')
      .set('Forwarded', 'for=192.0.2.12')
      .set('Content-Type', 'text/plain').send('test');
    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('AI_RATE_LIMITED');
  });

  it('rejects malformed JSON', async () => {
    const response = await request(makeApp())
      .post('/api/v1/unknown')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects oversized request bodies', async () => {
    const response = await request(makeApp())
      .post('/api/v1/unknown')
      .send({ data: 'a'.repeat(17000) });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('does not log headers, tokens or query values', async () => {
    const chunks: string[] = [];

    const stream = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk.toString());
        callback();
      }
    });

    const config = parseEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'info'
    });

    const app = createApp(config, createLogger(config, stream));

    await request(app)
      .get('/health?email=private-test@example.com')
      .set('Authorization', 'Bearer sensitive-test-token')
      .set('Cookie', 'session=sensitive-test-cookie');

    const logs = chunks.join('');

    expect(logs).toContain('requestId');
    expect(logs).not.toContain('private-test@example.com');
    expect(logs).not.toContain('sensitive-test-token');
    expect(logs).not.toContain('sensitive-test-cookie');
  });
});
