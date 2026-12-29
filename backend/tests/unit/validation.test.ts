import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { validateInput } from '../../src/middleware/validate.js';
import { AppError } from '../../src/utils/app-error.js';

const schema = z.strictObject({
  name: z.string().min(1)
});

describe('Schema validation', () => {
  it('returns validated input', () => {
    expect(validateInput(schema, { name: 'DSN' }))
      .toEqual({ name: 'DSN' });
  });

  it('rejects missing fields', () => {
    expect(() => validateInput(schema, {}))
      .toThrow(AppError);
  });

  it('rejects unknown fields', () => {
    expect(() => validateInput(schema, {
      name: 'DSN',
      unexpected: true
    })).toThrow(AppError);
  });
});