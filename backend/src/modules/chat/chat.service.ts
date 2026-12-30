import { createHash, createHmac } from 'node:crypto';
import type { AppConfig } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import { chatResponseSchema, type ChatRequest, type ChatResponse } from './chat.schema.js';

// Accommodate up to 48 structured sources, including repeated titles and UTF-8.
// Keep the upstream body bounded; the response schema still validates every field.
const MAX_RESPONSE_BYTES = 256 * 1024;

export class ChatProxyError extends AppError {
  constructor(status: number, code: string, message: string, readonly retryAfter?: string) {
    super(status, code, message);
  }
}

function invalidResponse(): AppError {
  return new AppError(502, 'AI_BAD_RESPONSE', 'The portfolio assistant returned an invalid response.');
}

async function readBoundedJson(response: Response): Promise<unknown> {
  if (!response.headers.get('content-type')?.toLowerCase().includes('application/json') || !response.body) {
    throw invalidResponse();
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) throw invalidResponse();
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } catch (error) {
    if (error instanceof AppError || (error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name))) {
      throw error;
    }
    throw invalidResponse();
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

function boundedRetryAfter(value: string | null): string {
  return value && /^\d{1,6}$/.test(value) ? String(Math.min(86401, Math.max(1, Number(value)))) : '60';
}

export class ChatService {
  constructor(private readonly config: AppConfig, private readonly fetcher: typeof fetch = fetch) {}

  async ask(input: ChatRequest, peer: string): Promise<ChatResponse> {
    if (!this.config.AI_ENABLED) {
      throw new AppError(503, 'AI_DISABLED', 'The portfolio assistant is currently unavailable.');
    }
    const signal = AbortSignal.timeout(this.config.AI_TIMEOUT_MS);
    try {
      const headers = new Headers({ 'Content-Type': 'application/json', Accept: 'application/json' });
      if (this.config.AI_PROXY_TOKEN) {
        headers.set('Authorization', 'Bearer ' + this.config.AI_PROXY_TOKEN);
        // The peer is validated by the deployment-specific ingress adapter.
        const digest = this.config.DEPLOYMENT_TARGET === 'vercel'
          ? createHmac('sha256', this.config.QUOTA_TOKEN!).update(peer).digest('hex')
          : createHash('sha256').update(peer).digest('hex');
        headers.set('X-DSN-Peer', digest);
      }
      if (this.config.DEPLOYMENT_TARGET === 'vercel' && this.config.AI_VERCEL_BYPASS) {
        headers.set('x-vercel-protection-bypass', this.config.AI_VERCEL_BYPASS);
      }
      const response = await this.fetcher(this.config.AI_SERVICE_URL + '/api/v1/chat', {
        method: 'POST', headers, body: JSON.stringify(input), signal, redirect: 'error',
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        if (response.status === 429) {
          throw new ChatProxyError(429, 'AI_RATE_LIMITED', 'The assistant has reached its usage limit.', boundedRetryAfter(response.headers.get('Retry-After')));
        }
        if (response.status === 503) {
          throw new AppError(503, 'AI_UNAVAILABLE', 'The portfolio assistant is temporarily unavailable.');
        }
        throw invalidResponse();
      }
      const result = chatResponseSchema.safeParse(await readBoundedJson(response));
      if (!result.success) throw invalidResponse();
      return result.data;
    } catch (error) {
      if (signal.aborted || (error instanceof Error && error.name === 'TimeoutError')) {
        throw new AppError(504, 'AI_TIMEOUT', 'The portfolio assistant took too long to respond.');
      }
      if (error instanceof AppError) throw error;
      // Do not expose upstream URLs, credentials, provider errors or submitted text.
      throw new AppError(503, 'AI_UNAVAILABLE', 'The portfolio assistant is temporarily unavailable.');
    }
  }
}
