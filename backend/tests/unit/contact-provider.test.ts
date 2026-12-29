import { describe, expect, it, vi } from 'vitest';
import { ResendContactProvider } from '../../src/modules/contact/contact.provider.js';

const input = { name: 'Visitor', email: 'visitor@example.com', message: 'Hello DSN' };
const options = { apiKey: 're_mock_key', fromEmail: 'onboarding@resend.dev', toEmail: 'owner@example.com', timeoutMs: 1000 };

function mockProvider() {
  const fetcher = vi.fn<typeof fetch>();
  return { fetcher, provider: new ResendContactProvider(options, fetcher) };
}

describe('Resend contact provider (mocked)', () => {
  it('posts plain text with a fixed sender, recipient and subject; returns the provider ID', async () => {
    const { provider, fetcher } = mockProvider();
    fetcher.mockResolvedValue(new Response(JSON.stringify({ id: 'mock-provider-id' }), { status: 200 }));
    await expect(provider.send(input)).resolves.toEqual({ id: 'mock-provider-id' });
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe('https://api.resend.com/emails');
    expect(init?.method).toBe('POST');
    expect(init?.redirect).toBe('error');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer re_mock_key');
    expect(JSON.parse(String(init?.body))).toEqual({
      from: options.fromEmail, to: [options.toEmail], subject: 'DSN portfolio enquiry',
      reply_to: input.email, text: 'Name: Visitor\nEmail: visitor@example.com\n\nHello DSN'
    });
  });
  it('rejects provider failures without leaking provider response data', async () => {
    const { provider, fetcher } = mockProvider();
    fetcher.mockResolvedValue(new Response('private-provider-error', { status: 403 }));
    await expect(provider.send(input)).rejects.toMatchObject({ status: 502, code: 'CONTACT_PROVIDER_ERROR' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('maps provider throttling to 503', async () => {
    const { provider, fetcher } = mockProvider();
    fetcher.mockResolvedValue(new Response(null, { status: 429 }));
    await expect(provider.send(input)).rejects.toMatchObject({ status: 503 });
  });
  it('rejects network failure without retrying or exposing raw errors', async () => {
    const { provider, fetcher } = mockProvider();
    fetcher.mockRejectedValue(new Error('private-network-error'));
    await expect(provider.send(input)).rejects.toMatchObject({ status: 502, message: 'Email provider could not be reached' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('handles timeout rejection as an uncertain upstream outcome', async () => {
    const { provider, fetcher } = mockProvider();
    fetcher.mockRejectedValue(new DOMException('Timed out', 'TimeoutError'));
    await expect(provider.send(input)).rejects.toMatchObject({ status: 502 });
  });
  it('rejects a malformed provider success body', async () => {
    const { provider, fetcher } = mockProvider();
    fetcher.mockResolvedValue(new Response('not JSON', { status: 200 }));
    await expect(provider.send(input)).rejects.toMatchObject({ status: 502 });
  });
  it('rejects a successful status without a valid acceptance ID', async () => {
    const { provider, fetcher } = mockProvider();
    fetcher.mockResolvedValue(new Response(JSON.stringify({ id: '' }), { status: 200 }));
    await expect(provider.send(input)).rejects.toMatchObject({ status: 502 });
  });
});
