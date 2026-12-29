import { z } from 'zod';
import { AppError } from '../utils/app-error.js';

export function validateInput<T extends z.ZodType>(
  schema: T,
  input: unknown
): z.output<T> {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Request validation failed',
      result.error.issues.map((issue) => ({
        code: issue.code,
        path: issue.path.map(String)
      }))
    );
  }

  return result.data;
}