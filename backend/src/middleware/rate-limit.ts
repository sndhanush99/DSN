import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import type { Request } from 'express';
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

export function createRateLimiter(config: AppConfig) {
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
