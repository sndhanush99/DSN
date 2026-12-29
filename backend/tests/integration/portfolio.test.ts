import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { portfolioData } from '../../src/modules/portfolio/portfolio.data.js';

function makeApp() {
  return createApp(parseEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }));
}

const base = '/api/v1';
const projectIds = ['dsn-beyond-the-code', 'ai-tool-for-dermatology', 'sample-photography', 'sample-video'];

describe('Portfolio REST API', () => {
  it('returns the public profile and a consistent success envelope', async () => {
    const response = await request(makeApp()).get(`${base}/profile`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true, data: portfolioData.profile,
      requestId: response.headers['x-request-id']
    });
  });

  it('returns all four projects with unchanged IDs and optional fields', async () => {
    const response = await request(makeApp()).get(`${base}/projects`);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(portfolioData.projects);
    expect(response.body.data.map((item: { id: string }) => item.id)).toEqual(projectIds);
  });

  it.each(projectIds)('returns project details for %s', async (id) => {
    const response = await request(makeApp()).get(`${base}/projects/${id}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(portfolioData.projects.find((item) => item.id === id));
  });

  it('returns 404 for a missing but valid slug', async () => {
    const response = await request(makeApp()).get(`${base}/projects/missing-project`);
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('PROJECT_NOT_FOUND');
  });

  it('returns 400 for a malformed slug', async () => {
    const response = await request(makeApp()).get(`${base}/projects/INVALID%20SLUG`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects malformed URI encoding without exposing internals', async () => {
    const response = await request(makeApp()).get(`${base}/projects/%E0%A4%A`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_REQUEST');
  });

  it('rejects unsupported query parameters on list endpoints', async () => {
    for (const endpoint of ['profile', 'projects', 'skills', 'experience', 'education', 'certifications']) {
      const response = await request(makeApp()).get(`${base}/${endpoint}?unexpected=true`);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('rejects unsupported query parameters on project details', async () => {
    const response = await request(makeApp()).get(`${base}/projects/sample-video?unknown=true`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns seven unchanged skill categories and 42 technologies', async () => {
    const response = await request(makeApp()).get(`${base}/skills`);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(portfolioData.skills);
    expect(response.body.data).toHaveLength(7);
    expect(portfolioData.skills.reduce((count, group) => count + group.technologies.length, 0)).toBe(42);
  });

  it('returns the single reviewed professional experience entry', async () => {
    const response = await request(makeApp()).get(`${base}/experience`);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(portfolioData.experience);
    expect(response.body.data).toHaveLength(1);
  });

  it('returns the three reviewed education entries in frontend order', async () => {
    const response = await request(makeApp()).get(`${base}/education`);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(portfolioData.education);
    expect(response.body.data).toHaveLength(3);
  });

  it('returns the five reviewed certification entries', async () => {
    const response = await request(makeApp()).get(`${base}/certifications`);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(portfolioData.certifications);
    expect(response.body.data).toHaveLength(5);
  });

  it('uses the existing CORS allowlist on versioned APIs', async () => {
    const response = await request(makeApp()).get(`${base}/projects`)
      .set('Origin', 'https://unapproved.example');
    expect(response.status).toBe(403);
  });
});
