import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { deploymentPeer, socketRateLimitKey } from '../../middleware/rate-limit.js';
import type { AppConfig } from '../../config/env.js';
import { validateInput } from '../../middleware/validate.js';
import { sendError, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import { emptyQuerySchema } from '../portfolio/portfolio.schema.js';
import { chatRequestSchema, chatResponseSchema } from './chat.schema.js';
import { ChatProxyError, ChatService } from './chat.service.js';

export function createChatRouter(config: AppConfig) {
  const router = Router();
  const service = new ChatService(config);
  const limiter = rateLimit({
    windowMs: 60000, limit: config.AI_RATE_LIMIT_MAX,
    keyGenerator: socketRateLimitKey,
    standardHeaders: 'draft-8', legacyHeaders: false, identifier: 'chat',
    handler: (_req, res) => {
      sendError(res, 429, 'AI_RATE_LIMITED', 'The assistant has reached its usage limit.');
    }
  });

  router.post('/chat', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  }, (req, res, next) => {
    if (config.DEPLOYMENT_TARGET === 'vercel') return next();
    return limiter(req, res, next);
  }, async (req, res) => {
    if (!req.is('application/json')) {
      throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json');
    }
    validateInput(emptyQuerySchema, req.query);
    const input = validateInput(chatRequestSchema, req.body);
    try {
      const peer = deploymentPeer(req, config);
      if (!peer) throw new AppError(503, 'QUOTA_UNAVAILABLE', 'Service temporarily unavailable.');
      const reply = await service.ask(input, peer);
      sendSuccess(res, chatResponseSchema, reply);
    } catch (error) {
      if (error instanceof ChatProxyError && error.retryAfter) {
        res.setHeader('Retry-After', error.retryAfter);
      }
      throw error;
    }
  });

  return router;
}
