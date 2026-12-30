import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import type { Request, RequestHandler } from 'express';
import type { AppConfig } from '../config/env.js';
import { sendError } from '../utils/api-response.js';

// Deliberately use the transport peer, not client-controlled Forwarded headers.
// A deployment-specific trusted ingress and shared rate-limit store must be
// evaluated before enabling client-level rate limits behind a production proxy.
export function socketRateLimitKey(req: Request): string {
  const peer = req.socket.remoteAddress;
  // Aggregate IPv6 addresses consistently with express-rate-limit's default.
  return peer ? ipKeyGenerator(peer, 56) : 'unknown-peer';
}

// This header is consumed only by the staged Vercel entry point. Vercel
// overwrites it at its trusted ingress. Never enable Express trust proxy globally.
export function deploymentPeer(req: Request, config: AppConfig): string | undefined {
  if (config.DEPLOYMENT_TARGET !== 'vercel') return socketRateLimitKey(req);
  const address = req.get('x-vercel-forwarded-for');
  if (!address || !isIP(address)) return undefined;
  return ipKeyGenerator(address, 56);
}

export function createHostedRateLimiter(config: AppConfig, fetcher: typeof fetch = fetch): RequestHandler {
  return async (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'GET' && req.path === '/health') { next(); return; }
    const peer = deploymentPeer(req, config);
    if (!peer || !config.QUOTA_TOKEN || !config.SUPABASE_URL || !config.SUPABASE_PUBLISHABLE_KEY) {
      sendError(res, 503, 'QUOTA_UNAVAILABLE', 'Service temporarily unavailable.');
      return;
    }
    try {
      const digest = createHmac('sha256', config.QUOTA_TOKEN).update(peer).digest('hex');
      const upstream = await fetcher(config.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/dsn_reserve_quota', {
        method: 'POST',
        headers: { apikey: config.SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_token: config.QUOTA_TOKEN, p_kind: 'web', p_peer: digest, p_size: 0 }),
        signal: AbortSignal.timeout(5000), redirect: 'error',
      });
      if (!upstream.ok) throw new Error('QUOTA_RPC_FAILED');
      const result: unknown = await upstream.json();
      if (!result || typeof result !== 'object' || !('allowed' in result) || typeof result.allowed !== 'boolean' ||
          !('retry_after' in result) || typeof result.retry_after !== 'number' ||
          !Number.isInteger(result.retry_after) || result.retry_after < 0 || result.retry_after > 86401 ||
          (result.allowed ? result.retry_after !== 0 : result.retry_after === 0)) {
        throw new Error('QUOTA_RPC_BAD_RESPONSE');
      }
      if (!result.allowed) {
        res.setHeader('Retry-After', String(result.retry_after));
        sendError(res, 429, 'RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.');
        return;
      }
    } catch {
      sendError(res, 503, 'QUOTA_UNAVAILABLE', 'Service temporarily unavailable.');
      return;
    }
    next();
  };
}

export function createRateLimiter(config: AppConfig): RequestHandler {
  if (config.DEPLOYMENT_TARGET === 'vercel') return createHostedRateLimiter(config);
  return rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    limit: config.RATE_LIMIT_MAX,
    keyGenerator: socketRateLimitKey,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(
        res,
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many requests. Please try again later.'
      );
    }
  });
}
