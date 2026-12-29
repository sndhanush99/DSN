import type { RequestHandler } from 'express';
import { validateInput } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/api-response.js';
import { contactAcceptedSchema, contactQuerySchema, contactRequestSchema } from './contact.schema.js';
import type { ContactService } from './contact.service.js';

export function createContactController(service: ContactService): RequestHandler {
  return async (req, res) => {
    validateInput(contactQuerySchema, req.query);
    const message = validateInput(contactRequestSchema, req.body);
    const accepted = await service.submit(message);
    sendSuccess(res, contactAcceptedSchema, accepted, 202);
  };
}
