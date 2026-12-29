import type { RequestHandler } from 'express';
import { healthQuerySchema, healthSchema } from './health.schema.js';
import { validateInput } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/api-response.js';

export const getHealth: RequestHandler = (req, res) => {
  validateInput(healthQuerySchema, req.query);

  sendSuccess(res, healthSchema, {
    status: 'ok'
  });
};