// Run from backend/: node --env-file=.env --import tsx scripts/verify-supabase.ts
// Opt-in test: reads the linked hosted development project; it never writes data.
import assert from 'node:assert/strict';
import request from 'supertest';
import { parseEnv } from '../src/config/env.js';
import { createPortfolioRepository } from '../src/config/supabase.js';
import { StaticPortfolioRepository } from '../src/modules/portfolio/portfolio.repository.js';
import { createApp } from '../src/app.js';

async function main() {
  const config = parseEnv({ ...process.env, LOG_LEVEL: 'silent', CONTACT_ENABLED: 'false' });
  if (config.PORTFOLIO_DATA_SOURCE !== 'supabase') {
    throw new Error('PORTFOLIO_DATA_SOURCE must be supabase');
  }

  const database = createPortfolioRepository(config);
  const baseline = new StaticPortfolioRepository();
  const expectedProjects = await baseline.listProjects();
  const first = expectedProjects[0];
  if (!first) throw new Error('Static portfolio snapshot has no projects');

  const checks: Array<[string, () => Promise<unknown>, () => Promise<unknown>]> = [
    ['Profile', () => database.getProfile(), () => baseline.getProfile()],
    ['Projects', () => database.listProjects(), () => baseline.listProjects()],
    ['Project detail', () => database.findProjectBySlug(first.id), () => baseline.findProjectBySlug(first.id)],
    ['Missing project', () => database.findProjectBySlug('dsn-nonexistent-smoke-test'), () => baseline.findProjectBySlug('dsn-nonexistent-smoke-test')],
    ['Skills', () => database.listSkills(), () => baseline.listSkills()],
    ['Experience', () => database.listExperience(), () => baseline.listExperience()],
    ['Education', () => database.listEducation(), () => baseline.listEducation()],
    ['Certifications', () => database.listCertifications(), () => baseline.listCertifications()]
  ];

  for (const [label, actual, expected] of checks) {
    try {
      assert.deepStrictEqual(await actual(), await expected());
    } catch {
      throw new Error(`FAIL: repository parity for ${label}`);
    }
    console.log(`PASS: repository parity — ${label}`);
  }

  const app = createApp(config, undefined, undefined, database);
  const staticApp = createApp(config, undefined, undefined, baseline);
  const routes = [
    '/profile', '/projects', `/projects/${first.id}`, '/skills',
    '/experience', '/education', '/certifications'
  ];

  for (const route of routes) {
    const actual = await request(app).get('/api/v1' + route);
    const expected = await request(staticApp).get('/api/v1' + route);
    assert.equal(actual.status, 200, `FAIL: API status for ${route}`);
    assert.equal(expected.status, 200, `FAIL: static API status for ${route}`);
    // Compare the actual response payload, excluding request IDs/headers.
    assert.ok(Object.hasOwn(actual.body, 'data'), `FAIL: response envelope for ${route}`);
    try {
      assert.deepStrictEqual(actual.body.data, expected.body.data);
    } catch {
      throw new Error(`FAIL: API payload parity for ${route}`);
    }
    console.log(`PASS: API parity — ${route}`);
  }

  const missing = await request(app).get('/api/v1/projects/dsn-nonexistent-smoke-test');
  assert.equal(missing.status, 404, 'FAIL: missing project HTTP status');
  console.log('PASS: missing project returns 404');
  console.log('SUCCESS: 8 repository checks + 8 HTTP checks passed');
}

main().catch(error => {
  // Error messages raised above identify a failing check without dumping data.
  console.error(error instanceof Error ? error.message : 'Supabase verification failed');
  process.exitCode = 1;
});
