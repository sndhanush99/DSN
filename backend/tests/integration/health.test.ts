import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';

function makeApp() {
  return createApp(parseEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent'
  }));
}

describe('Health API', () => {
  it('returns a successful health response', async () => {
    const response = await request(makeApp()).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: { status: 'ok' }
    });

    expect(response.body.requestId)
      .toBe(response.headers['x-request-id']);
  });

  it('generates unique request IDs', async () => {
    const app = makeApp();

    const first = await request(app).get('/health');
    const second = await request(app).get('/health');

    expect(first.body.requestId).not.toBe(second.body.requestId);
  });

  it('rejects unsupported query parameters', async () => {
    const response = await request(makeApp())
      .get('/health?unexpected=true');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns a consistent 404 response', async () => {
    const response = await request(makeApp()).get('/unknown');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});