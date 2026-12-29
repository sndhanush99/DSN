import { z } from 'zod';

// Matches the reviewed Angular contact form; the optional website is a honeypot.
export const contactRequestSchema = z.strictObject({
  name: z.string().max(100).trim().min(1).regex(/^[^\x00-\x1f\x7f]+$/),
  email: z.string().max(254).trim().email(),
  message: z.string().max(1500).trim().min(1).refine((value) => !value.includes('\0')),
  website: z.string().max(0).optional()
});

export const contactQuerySchema = z.strictObject({});
export const providerIdSchema = z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/);

export const contactAcceptedSchema = z.strictObject({
  status: z.literal('accepted'),
  messageId: providerIdSchema
});

export type ContactRequest = z.infer<typeof contactRequestSchema>;
export type ContactAccepted = z.infer<typeof contactAcceptedSchema>;
export type ContactMessage = Pick<ContactRequest, 'name' | 'email' | 'message'>;
