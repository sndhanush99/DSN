import { createApp } from './app.js';
import { parseEnv } from './config/env.js';
import { createLogger } from './config/logger.js';
import { createPortfolioRepository } from './config/supabase.js';

try {
  const config = parseEnv();
  const logger = createLogger(config);
  const repository = createPortfolioRepository(config);
  const app = createApp(config, logger, undefined, repository);

  const server = app.listen(config.PORT, '127.0.0.1', () => {
    logger.info({
      port: config.PORT,
      environment: config.NODE_ENV,
      portfolioDataSource: config.PORTFOLIO_DATA_SOURCE
    }, 'DSN backend started');
  });

  server.on('error', () => {
    logger.error({
      code: 'SERVER_ERROR'
    }, 'Backend server failed');

    process.exitCode = 1;
  });

  const shutdown = () => {
    logger.info('Backend shutting down');

    server.close((error) => {
      if (error) {
        process.exitCode = 1;
      }
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  console.error('Backend startup failed. Check environment configuration.');
  process.exitCode = 1;
}
