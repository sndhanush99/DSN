import { rateLimit } from 'express-rate-limit';
import type { AppConfig } from '../config/env.js';
import { sendError } from '../utils/api-response.js';

export function createRateLimiter(config: AppConfig) {
  return rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    limit: config.RATE_LIMIT_MAX,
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