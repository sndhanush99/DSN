import './docs/zod-openapi.js';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';

import type { AppConfig } from './config/env.js';
import { createLogger } from './config/logger.js';
import { AppError } from './utils/app-error.js';
import { createErrorHandler } from './middleware/error-handler.js';
import { createRateLimiter } from './middleware/rate-limit.js';
import { notFound } from './middleware/not-found.js';
import { createHealthRouter } from './modules/health/health.routes.js';
import { createApiRouter } from './routes/index.js';
import { createDocsRouter } from './docs/docs.routes.js';
import type { ContactProvider } from './modules/contact/contact.provider.js';
import type { PortfolioRepository } from './modules/portfolio/portfolio.repository.js';
import { createPortfolioRepository } from './config/supabase.js';

export function createApp(
  config: AppConfig,
  logger = createLogger(config),
  contactProvider?: ContactProvider,
  portfolioRepository?: PortfolioRepository
) {
  // Existing static fixtures remain the default for direct test construction.
  // Supabase mode is never silently replaced by static data.
  const repository = portfolioRepository ??
    (config.PORTFOLIO_DATA_SOURCE === 'supabase'
      ? createPortfolioRepository(config)
      : undefined);
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', false);

  app.use(pinoHttp({
    logger,
    genReqId: (_req, res) => {
      const requestId = randomUUID();

      res.setHeader('X-Request-Id', requestId);

      return requestId;
    },
    wrapSerializers: false,
    serializers: {
      req: (req: IncomingMessage) => ({
        method: req.method
      }),
      res: (res: ServerResponse) => ({
        statusCode: res.statusCode
      }),
      err: () => ({
        type: 'RequestError'
      })
    },
    customProps: (_req, res) => ({
      requestId: res.getHeader('X-Request-Id')
    }),
    customSuccessMessage: () => 'Request completed',
    customErrorMessage: () => 'Request failed'
  }));

  app.use(helmet());

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || config.CORS_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new AppError(
        403,
        'ORIGIN_NOT_ALLOWED',
        'Origin is not allowed'
      ));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    exposedHeaders: ['X-Request-Id', 'Retry-After'],
    credentials: false
  }));

  app.use(createRateLimiter(config));

  app.use(express.json({
    limit: config.JSON_BODY_LIMIT,
    strict: true
  }));

  app.use('/health', createHealthRouter());
  app.use('/api/v1', createApiRouter(config, contactProvider, repository));

  if (config.SWAGGER_ENABLED) {
    app.use('/api-docs', createDocsRouter());
  }

  app.use(notFound);
  app.use(createErrorHandler(logger));

  return app;
}
