import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';

const endpoint = '/api/v1/chat';
const input = { question: 'What projects are published?' };
const reply = {
  status: 'answered', answer: 'Public project [1]',
  sources: [{ citation: 1, source_table: 'projects', source_id: 'demo',
    section: 'projects', title: 'Demo', excerpt: 'A public project.' }], action: null
};
const greeting = {
  status: 'answered',
  answer: "Hello. I am DSN's portfolio assistant. I can help you explore Dhanush's public projects, skills, professional experience, education and certifications. How may I assist you?",
  sources: [], action: null
};
const thanks = {
  ...greeting,
  answer: 'You are welcome. Please let me know if you would like to explore another part of the portfolio.'
};
const contactAction = { type: 'contact_section', target: 'contact', label: 'Contact Dhanush by email' };
const clarification = {
  status: 'insufficient_context',
  answer: 'Could you please specify which project, skill, experience, education entry or certification you would like me to explain?',
  sources: [], action: null
};
function numberedSources(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    ...reply.sources[0]!, citation: i + 1, source_id: 'demo-' + i
  }));
}
const token = 'test-only-shared-token-not-a-real-secret-123';
function app(overrides: Record<string, unknown> = {}) {
  return createApp(parseEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent', AI_ENABLED: 'true', ...overrides }));
}
function mockResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json', ...headers }
  }));
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
afterEach(() => vi.unstubAllGlobals());

describe('AI proxy', () => {
  it('preserves validated citations and authenticates only upstream', async () => {
    const fetcher = mockResponse(reply);
    const result = await request(app({ AI_PROXY_TOKEN: token })).post(endpoint)
      .set('Origin', 'http://localhost:4200').set('X-Forwarded-For', 'untrusted').send(input).expect(200);
    expect(result.body.data).toEqual(reply);
    expect(result.headers['cache-control']).toBe('no-store');
    expect(result.body.requestId).toBeTruthy();
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, options] = fetcher.mock.calls[0]!;
    expect(url).toBe('http://127.0.0.1:8000/api/v1/chat');
    expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer ' + token);
    expect(new Headers(options?.headers).get('X-DSN-Peer')).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.parse(String(options?.body))).toEqual({ ...input, previous_questions: [], needs_contact: false });
    expect(result.text).not.toContain(token);
  });
  it.each([
    { question: ' ' }, { question: 'x'.repeat(501) },
    { ...input, previous_questions: ['a', 'b', 'c'] },
    { ...input, previous_questions: ['x'.repeat(251)] },
    { ...input, provider_url: 'https://example.com' },
  ])('rejects invalid request without calling AI', async payload => {
    const f = mockResponse(reply);
    await request(app()).post(endpoint).send(payload).expect(400);
    expect(f).not.toHaveBeenCalled();
  });
  it('rejects non-JSON and unsupported query', async () => {
    const f = mockResponse(reply);
    await request(app()).post(endpoint).type('text').send('test').expect(415);
    await request(app()).post(endpoint + '?url=x').send(input).expect(400);
    expect(f).not.toHaveBeenCalled();
  });
  it('preserves blocked CORS origins', async () => {
    const f = mockResponse(reply);
    await request(app()).post(endpoint).set('Origin', 'https://example.com').send(input).expect(403);
    expect(f).not.toHaveBeenCalled();
  });
  it('returns safe quota response and Retry-After', async () => {
    mockResponse({ detail: 'private' }, 429, { 'Retry-After': '61' });
    const result = await request(app()).post(endpoint).send(input).expect(429);
    expect(result.body.error.code).toBe('AI_RATE_LIMITED');
    expect(result.headers['retry-after']).toBe('61');
    expect(result.text).not.toContain('private');
  });
  it('never calls provider when disabled', async () => {
    const f = mockResponse(reply);
    const result = await request(app({ AI_ENABLED: 'false' })).post(endpoint).send(input).expect(503);
    expect(result.body.error.code).toBe('AI_DISABLED');
    expect(f).not.toHaveBeenCalled();
  });
  it.each([['Hello', greeting], ['Thank you', thanks]] as const)(
    'accepts the exact professional conversational response for %s', async (question, body) => {
      mockResponse(body);
      const result = await request(app()).post(endpoint).send({ question }).expect(200);
      expect(result.body.data).toEqual(body);
    }
  );
  it.each([6, 48])('preserves %i structured sources without inline citation markers', async count => {
    const body = { ...reply, answer: 'Verified public projects and technologies.', sources: numberedSources(count) };
    mockResponse(body);
    const result = await request(app()).post(endpoint).send(input).expect(200);
    expect(result.body.data).toEqual(body);
  });
  it('accepts a bounded structured response above the old 64 KiB limit', async () => {
    const body = { ...reply, answer: 'Verified portfolio information.', sources: numberedSources(48).map(source => ({
      ...source, title: '界'.repeat(250), source_id: source.source_id.padEnd(250, 's'),
      excerpt: '界'.repeat(160)
    })) };
    expect(Buffer.byteLength(JSON.stringify(body))).toBeGreaterThan(64 * 1024);
    mockResponse(body);
    const result = await request(app()).post(endpoint).send(input).expect(200);
    expect(result.body.data.sources).toHaveLength(48);
  });
  it.each([null, contactAction])('preserves clarification with optional contact action', async action => {
    const body = { ...clarification, action };
    mockResponse(body);
    const result = await request(app()).post(endpoint).send({ question: 'Tell me more' }).expect(200);
    expect(result.body.data).toEqual(body);
  });
  it.each([
    { ...reply, sources: numberedSources(49) },
    { ...reply, sources: [{ ...reply.sources[0]!, citation: 2 }] },
    { ...reply, sources: [reply.sources[0], reply.sources[0]] },
    { ...reply, sources: [{ ...reply.sources[0]!, source_table: 'private' }] },
    { ...reply, sources: [{ ...reply.sources[0]!, excerpt: 'x'.repeat(1401) }] },
    { ...greeting, answer: greeting.answer + ' Unverified factual assertion.' },
    { ...greeting, action: contactAction },
    { ...clarification, action: { ...contactAction, target: 'https://example.com' } },
    { ...clarification, unexpected: 'value' },
  ])('rejects malformed or ungrounded upstream responses', async body => {
    mockResponse(body);
    const result = await request(app()).post(endpoint).send(input).expect(502);
    expect(result.body.error.code).toBe('AI_BAD_RESPONSE');
  });
  it('keeps the upstream byte limit even for malformed oversized bodies', async () => {
    mockResponse({ ...reply, answer: 'x'.repeat(257 * 1024) });
    const result = await request(app()).post(endpoint).send(input).expect(502);
    expect(result.body.error.code).toBe('AI_BAD_RESPONSE');
  });
  it('rejects an ungrounded answered payload', async () => {
    mockResponse({ ...reply, sources: [] });
    await request(app()).post(endpoint).send(input).expect(502);
  });
  it('rejects oversized upstream replies', async () => {
    mockResponse({ ...reply, answer: 'x'.repeat(70000) });
    await request(app()).post(endpoint).send(input).expect(502);
  });
  it('sanitizes provider failures and does not retry', async () => {
    const f = vi.fn<typeof fetch>().mockRejectedValue(new Error('private provider diagnostic'));
    vi.stubGlobal('fetch', f);
    const result = await request(app()).post(endpoint).send(input).expect(503);
    expect(result.text).not.toContain('private provider diagnostic');
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('maps upstream timeout', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new DOMException('aborted', 'TimeoutError')));
    const result = await request(app()).post(endpoint).send(input).expect(504);
    expect(result.body.error.code).toBe('AI_TIMEOUT');
  });
  it('retains an Express per-peer limiter', async () => {
    const f = mockResponse(reply);
    const instance = app({ AI_RATE_LIMIT_MAX: '1' });
    await request(instance).post(endpoint).send(input).expect(200);
    await request(instance).post(endpoint).send(input).expect(429);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('rejects remote HTTP and unauthenticated remote AI origins', () => {
    expect(() => parseEnv({ AI_ENABLED: 'true', AI_SERVICE_URL: 'http://example.com' })).toThrow();
    expect(() => parseEnv({ AI_ENABLED: 'true', AI_SERVICE_URL: 'https://example.com' })).toThrow();
    expect(() => parseEnv({ AI_ENABLED: 'true', AI_SERVICE_URL: 'https://example.com/path' })).toThrow();
  });
});
