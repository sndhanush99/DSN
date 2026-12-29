import type { Response } from 'express';
import { z } from 'zod';
import type { ErrorDetail } from './app-error.js';

export function successEnvelope<T extends z.ZodType>(schema: T) {
  return z.strictObject({
    success: z.literal(true),
    data: schema,
    requestId: z.uuid()
  });
}

export const errorResponseSchema = z.strictObject({
  success: z.literal(false),
  error: z.strictObject({
    code: z.string(),
    message: z.string(),
    details: z.array(z.strictObject({
      code: z.string(),
      path: z.array(z.string())
    }))
  }),
  requestId: z.uuid()
});

export function getRequestId(res: Response): string {
  return String(res.getHeader('X-Request-Id'));
}

export function sendSuccess<T extends z.ZodType>(
  res: Response,
  schema: T,
  data: z.input<T>,
  status = 200
): void {
  const response = successEnvelope(schema).parse({
    success: true,
    data,
    requestId: getRequestId(res)
  });

  res.status(status).json(response);
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details: ErrorDetail[] = []
): void {
  const response = errorResponseSchema.parse({
    success: false,
    error: { code, message, details },
    requestId: getRequestId(res)
  });

  res.status(status).json(response);
}