import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/config/logger.js';
import { createErrorHandler } from '../../src/middleware/error-handler.js';
import { createConfiguredProvider } from '../../src/modules/contact/contact.provider.js';

const logger = createLogger(parseEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }));

function parserFailureApp(type: string) {
  const app = express();
  app.use((_req, res, next) => {
    res.setHeader('X-Request-Id', randomUUID());
    next();
  });
  app.get('/failure', (_req, _res, next) => {
    next(Object.assign(new Error('private-parser-detail'), { type }));
  });
  app.use(createErrorHandler(logger));
  return app;
}

describe('Additional error paths and configuration guards', () => {
  it('delegates to the next error handler when response headers have already been sent', () => {
    const handler = createErrorHandler(logger);
    const next = vi.fn<(error?: unknown) => void>();
    const error = new Error('after response started');
    handler(error, {} as Request, { headersSent: true } as Response, next);
    expect(next).toHaveBeenCalledWith(error);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it.each(['encoding.unsupported', 'charset.unsupported'])(
    'maps %s to a sanitized 415 response', async (type) => {
      const response = await request(parserFailureApp(type)).get('/failure');
      expect(response.status).toBe(415);
      expect(response.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
      expect(JSON.stringify(response.body)).not.toContain('private-parser-detail');
    }
  );

  it.each(['request.aborted', 'request.size.invalid'])(
    'maps %s to a sanitized 400 response', async (type) => {
      const response = await request(parserFailureApp(type)).get('/failure');
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_REQUEST');
      expect(JSON.stringify(response.body)).not.toContain('private-parser-detail');
    }
  );

  it('fails closed if enabled contact configuration is incomplete even when constructed directly', () => {
    const config = { ...parseEnv({}), CONTACT_ENABLED: true };
    expect(() => createConfiguredProvider(config)).toThrow('Contact configuration incomplete');
  });
});
