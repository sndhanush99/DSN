import { Router } from 'express';
import type { AppConfig } from '../config/env.js';
import { createPortfolioRouter } from '../modules/portfolio/portfolio.routes.js';
import { createContactRouter } from '../modules/contact/contact.routes.js';
import type { ContactProvider } from '../modules/contact/contact.provider.js';

export function createApiRouter(config: AppConfig, contactProvider?: ContactProvider) {
  const router = Router();
  router.use(createPortfolioRouter());
  router.use(createContactRouter(config, contactProvider));
  return router;
}
