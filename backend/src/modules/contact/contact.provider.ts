import { z } from 'zod';
import type { AppConfig } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import { providerIdSchema } from './contact.schema.js';
import type { ContactMessage } from './contact.schema.js';

export interface ContactProvider {
  send(message: ContactMessage): Promise<{ id: string }>;
}

type ResendOptions = {
  apiKey: string;
  fromEmail: string;
  toEmail: string;
  timeoutMs: number;
};

const acceptanceSchema = z.object({ id: providerIdSchema });

export class ResendContactProvider implements ContactProvider {
  private readonly options: ResendOptions;
  private readonly fetcher: typeof fetch;

  constructor(options: ResendOptions, fetcher: typeof fetch = fetch) {
    this.options = options;
    this.fetcher = fetcher;
  }

  async send(message: ContactMessage): Promise<{ id: string }> {
    const { apiKey, fromEmail, toEmail, timeoutMs } = this.options;
    const signal = AbortSignal.timeout(timeoutMs);
    let response: Response;

    try {
      response = await this.fetcher('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        redirect: 'error',
        signal,
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          subject: 'DSN portfolio enquiry',
          reply_to: message.email,
          text: `Name: ${message.name}\nEmail: ${message.email}\n\n${message.message}`
        })
      });
    } catch {
      // No raw fetch errors, provider response bodies or personal data in logs/responses.
      throw new AppError(502, 'CONTACT_PROVIDER_ERROR', 'Email provider could not be reached');
    }

    if (response.status === 429) {
      throw new AppError(503, 'CONTACT_PROVIDER_UNAVAILABLE', 'Email provider is temporarily unavailable');
    }

    if (!response.ok) {
      throw new AppError(502, 'CONTACT_PROVIDER_ERROR', 'Email provider rejected the request');
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      throw new AppError(502, 'CONTACT_PROVIDER_ERROR', 'Invalid response from email provider');
    }

    const accepted = acceptanceSchema.safeParse(json);
    if (!accepted.success) {
      throw new AppError(502, 'CONTACT_PROVIDER_ERROR', 'Email provider did not confirm acceptance');
    }

    // Acceptance is not a delivery receipt. Do not automatically retry unknown outcomes.
    return accepted.data;
  }
}

export function createConfiguredProvider(config: AppConfig): ContactProvider | undefined {
  if (!config.CONTACT_ENABLED) return undefined;
  const { CONTACT_API_KEY, CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL, CONTACT_TIMEOUT_MS } = config;
  if (!CONTACT_API_KEY || !CONTACT_FROM_EMAIL || !CONTACT_TO_EMAIL) {
    throw new Error('Contact configuration incomplete');
  }
  return new ResendContactProvider({
    apiKey: CONTACT_API_KEY,
    fromEmail: CONTACT_FROM_EMAIL,
    toEmail: CONTACT_TO_EMAIL,
    timeoutMs: CONTACT_TIMEOUT_MS
  });
}
