import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { createOpenApiDocument } from '../../src/docs/openapi.js';

function makeApp(overrides: Record<string, unknown> = {}) {
  return createApp(parseEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent', ...overrides }));
}

describe('Swagger and OpenAPI', () => {
  it('generates a document for all ten functional API endpoints', () => {
    const doc = createOpenApiDocument();
    expect(doc.openapi).toBe('3.1.0');
    expect(Object.keys(doc.paths ?? {}).sort()).toEqual([
      '/health', '/api/v1/profile', '/api/v1/projects', '/api/v1/projects/{slug}',
      '/api/v1/skills', '/api/v1/experience', '/api/v1/education', '/api/v1/certifications', '/api/v1/contact', '/api/v1/chat'
    ].sort());
    expect(doc.servers).toEqual([{ url: '/' }]);
  });
  it('documents project path parameters and shared error responses', async () => {
    const response = await request(makeApp()).get('/api-docs/openapi.json');
    expect(response.status).toBe(200);
    expect(response.body.paths['/api/v1/projects/{slug}'].get.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'slug', in: 'path', required: true })
    ]));
    expect(response.body.paths['/api/v1/projects/{slug}'].get.responses['404']).toBeDefined();
  });
  it('documents contact request and acceptance, validation and provider failures', async () => {
    const { body } = await request(makeApp()).get('/api-docs/openapi.json').expect(200);
    const operation = body.paths['/api/v1/contact'].post;
    expect(operation.requestBody.required).toBe(true);
    expect(operation.requestBody.content['application/json'].schema.properties).toEqual(expect.objectContaining({ name: expect.any(Object), email: expect.any(Object), message: expect.any(Object) }));
    for (const status of [202, 400, 403, 413, 415, 429, 500, 502, 503]) {
      expect(operation.responses[String(status)]).toBeDefined();
    }
    expect(JSON.stringify(body)).not.toContain('CONTACT_API_KEY');
  });
  it('serves Swagger UI and locally hosted initialization script under security headers', async () => {
    const app = makeApp();
    const response = await request(app).get('/api-docs/').expect(200);
    expect(response.text).toContain('swagger-ui');
    expect(response.text).toContain('DSN API Documentation');
    expect(response.headers['content-security-policy']).toContain("script-src 'self'");
    expect(response.headers['cache-control']).toBe('no-store');
    await request(app).get('/api-docs/swagger-ui-init.js').expect(200);
  });
  it('disables docs in production by default', async () => {
    const app = makeApp({ NODE_ENV: 'production' });
    await request(app).get('/api-docs/').expect(404);
    await request(app).get('/api-docs/openapi.json').expect(404);
  });
  it('honors an explicit docs override', async () => {
    await request(makeApp({ SWAGGER_ENABLED: 'false' })).get('/api-docs/openapi.json').expect(404);
    await request(makeApp({ NODE_ENV: 'production', SWAGGER_ENABLED: 'true' })).get('/api-docs/openapi.json').expect(200);
  });
});
