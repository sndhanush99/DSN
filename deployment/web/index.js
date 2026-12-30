import express from 'express';
import { createApp } from './dist/app.js';
import { parseEnv } from './dist/config/env.js';
import { createLogger } from './dist/config/logger.js';
import { createPortfolioRepository } from './dist/config/supabase.js';

// The staged entry point is intentionally not a standalone local HTTP server.
// Only Vercel's verified ingress may supply the forwarded client identity.
if (process.env.VERCEL !== '1' || !['preview', 'production'].includes(process.env.VERCEL_ENV)) {
  throw new Error('Hosted runtime environment required');
}
const platformHost = process.env.VERCEL_URL;
if (!platformHost || !/^[a-z0-9-]+\.vercel\.app$/.test(platformHost)) {
  throw new Error('Invalid Vercel deployment origin');
}
const allowed = new Set([('https://' + platformHost)]);
for (const origin of (process.env.CORS_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean)) {
  allowed.add(origin);
}
const config = parseEnv({
  ...process.env,
  NODE_ENV: 'production',
  DEPLOYMENT_TARGET: 'vercel',
  PORTFOLIO_DATA_SOURCE: 'supabase',
  SWAGGER_ENABLED: 'false',
  CONTACT_ENABLED: 'false',
  CORS_ORIGINS: [...allowed].join(','),
});
const app = express();
app.disable('x-powered-by');
app.use(createApp(config, createLogger(config), undefined, createPortfolioRepository(config)));
export default app;
