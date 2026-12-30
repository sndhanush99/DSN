import { z } from 'zod';

// Mirror the FastAPI wire contract; no user-selected provider or URL.
export const chatRequestSchema = z.strictObject({
  question: z.string().trim().min(1).max(500),
  previous_questions: z.array(z.string().trim().min(1).max(250)).max(2).default([]),
  needs_contact: z.boolean().default(false)
});

// The enhanced FastAPI structured writer bounds a response at 48 sources.
// The semantic Gemini evidence selector remains limited to five.
const MAX_SOURCES = 48;
const CONVERSATIONAL_REPLIES = new Set([
  "Hello. I am DSN's portfolio assistant. I can help you explore Dhanush's public projects, skills, professional experience, education and certifications. How may I assist you?",
  "You are welcome. Please let me know if you would like to explore another part of the portfolio.",
]);

const sourceSchema = z.strictObject({
  citation: z.number().int().min(1).max(MAX_SOURCES),
  source_table: z.enum(['profiles', 'profile_identities', 'projects', 'skills', 'timeline_entries']),
  source_id: z.string().min(1).max(250),
  section: z.enum(['profile', 'projects', 'skills', 'experience', 'education', 'certifications']),
  title: z.string().min(1).max(250),
  excerpt: z.string().min(1).max(1400)
});

export const chatResponseSchema = z.strictObject({
  status: z.enum(['answered', 'insufficient_context', 'contact', 'blocked', 'unavailable', 'rate_limited']),
  answer: z.string().min(1).max(16000),
  sources: z.array(sourceSchema).max(MAX_SOURCES),
  action: z.strictObject({
    type: z.literal('contact_section'),
    target: z.literal('contact'),
    label: z.string().min(1).max(250)
  }).nullable()
}).superRefine((reply, context) => {
  // Only the AI service's exact, non-factual conversational replies may
  // be answered without evidence. Never exempt an arbitrary factual answer.
  if (reply.status === 'answered' && !reply.sources.length &&
      !(reply.action === null && CONVERSATIONAL_REPLIES.has(reply.answer))) {
    context.addIssue({ code: 'custom', path: ['sources'], message: 'Grounded answers require sources' });
  }
  if (reply.sources.some((source, index) => source.citation !== index + 1)) {
    context.addIssue({ code: 'custom', path: ['sources'], message: 'Invalid citation sequence' });
  }
});

export type ChatRequest = z.output<typeof chatRequestSchema>;
export type ChatResponse = z.output<typeof chatResponseSchema>;
