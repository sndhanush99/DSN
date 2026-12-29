import { z } from 'zod';

export const healthQuerySchema = z.strictObject({});

export const healthSchema = z.strictObject({
  status: z.literal('ok')
});