import { Router } from 'express';
import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { AppConfig } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import { sendError } from '../../utils/api-response.js';
import { createContactController } from './contact.controller.js';
import { createConfiguredProvider } from './contact.provider.js';
import type { ContactProvider } from './contact.provider.js';
import { ContactService } from './contact.service.js';

const requireJson: RequestHandler = (req, _res, next) => {
  if (!req.is('application/json')) {
    next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json'));
    return;
  }
  next();
};

export function createContactRouter(config: AppConfig, injectedProvider?: ContactProvider) {
  const router = Router();
  const provider = config.CONTACT_ENABLED ? injectedProvider ?? createConfiguredProvider(config) : undefined;
  const limiter = rateLimit({
    windowMs: config.CONTACT_RATE_LIMIT_WINDOW_MS,
    limit: config.CONTACT_RATE_LIMIT_MAX,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    identifier: 'contact',
    handler: (_req, res) => {
      sendError(res, 429, 'CONTACT_RATE_LIMIT_EXCEEDED', 'Too many contact requests. Please try again later.');
    }
  });
  router.post('/contact', limiter, requireJson, createContactController(new ContactService(provider)));
  return router;
}
