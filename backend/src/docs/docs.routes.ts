import { Router } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { createOpenApiDocument } from './openapi.js';

export function createDocsRouter() {
  const router = Router();
  const document = createOpenApiDocument();
  // Retain Helmet's default directives and script-src 'self'. Swagger on local HTTP
  // must not be upgraded to HTTPS simply because the docs are being viewed.
  router.use(helmet.contentSecurityPolicy({
    directives: { 'upgrade-insecure-requests': null }
  }));
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  router.get('/openapi.json', (_req, res) => { res.json(document); });

  const options = {
    customSiteTitle: 'DSN API Documentation',
    swaggerOptions: {
      url: '/api-docs/openapi.json',
      validatorUrl: null,
      persistAuthorization: false
    }
  };
  router.use(swaggerUi.serveFiles(document, options));
  router.get('/', swaggerUi.setup(document, options));
  return router;
}
