import { randomUUID } from 'node:crypto';
import express from 'express';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { parseEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/config/logger.js';
import { createErrorHandler } from '../../src/middleware/error-handler.js';

describe('Unexpected error handling', () => {
  it('does not expose internal errors or stack traces', async () => {
    const app = express();

    app.use((_req, res, next) => {
      res.setHeader('X-Request-Id', randomUUID());
      next();
    });

    app.get('/failure', () => {
      throw new Error('private-internal-error');
    });

    app.use(createErrorHandler(createLogger(parseEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent'
    }))));

    const response = await request(app).get('/failure');

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    expect(response.body.error.stack).toBeUndefined();
    expect(JSON.stringify(response.body))
      .not.toContain('private-internal-error');
  });
});