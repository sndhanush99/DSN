import { Router } from 'express';
import type { AppConfig } from '../config/env.js';
import { createPortfolioRouter } from '../modules/portfolio/portfolio.routes.js';
import { createChatRouter } from '../modules/chat/chat.routes.js';
import { createContactRouter } from '../modules/contact/contact.routes.js';
import type { ContactProvider } from '../modules/contact/contact.provider.js';
import type { PortfolioRepository } from '../modules/portfolio/portfolio.repository.js';

export function createApiRouter(
  config: AppConfig,
  contactProvider?: ContactProvider,
  portfolioRepository?: PortfolioRepository
) {
  const router = Router();
  router.use(createPortfolioRouter(portfolioRepository));
  router.use(createContactRouter(config, contactProvider));
  router.use(createChatRouter(config));
  return router;
}
