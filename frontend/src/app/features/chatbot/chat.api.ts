import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, timeout } from 'rxjs';
import { API_BASE, unwrap, type ApiEnvelope } from '../../core/api/api.config';
import type { ChatRequest, ChatReply } from './chat.models';

@Injectable({ providedIn: 'root' })
export class ChatApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);

  ask(request: ChatRequest) {
    return this.http.post<ApiEnvelope<ChatReply>>(this.base + '/chat', request).pipe(
      // Allow the configured Express timeout (up to 120s) to produce a safe error.
      timeout(125000),
      map(response => {
        const reply = unwrap(response);
        if (typeof reply.answer !== 'string' || !Array.isArray(reply.sources) ||
            !['answered', 'insufficient_context', 'contact', 'blocked', 'unavailable', 'rate_limited'].includes(reply.status)) {
          throw new Error('Invalid assistant response');
        }
        return reply;
      }),
    );
  }
}

export function chatFailure(error: unknown): { message: string; retrySeconds: number } {
  if (error instanceof HttpErrorResponse && error.status === 429) {
    const header = error.headers.get('Retry-After');
    const seconds = header && /^\d{1,6}$/.test(header)
      ? Math.min(86401, Math.max(1, Number(header))) : 60;
    return { message: 'The assistant has reached its current usage limit. Please try again later or contact Dhanush directly.', retrySeconds: seconds };
  }
  if ((error instanceof HttpErrorResponse && error.status === 504) ||
      (error instanceof Error && error.name === 'TimeoutError')) {
    return { message: 'The assistant took too long to respond. You can retry or use the contact section.', retrySeconds: 0 };
  }
  return { message: 'The assistant is temporarily unavailable. Please try again or use the contact section.', retrySeconds: 0 };
}
