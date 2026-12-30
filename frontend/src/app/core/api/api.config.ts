import { InjectionToken } from '@angular/core';

// The dev proxy forwards this same-origin path to Express. Production will
// forward the same path at the hosting edge; no private URLs or keys in Angular.
export const API_BASE = new InjectionToken<string>('DSN public API base', {
  providedIn: 'root', factory: () => '/api/v1',
});

export interface ApiEnvelope<T> {
  readonly success: true;
  readonly data: T;
  readonly requestId: string;
}

export function unwrap<T>(response: ApiEnvelope<T>): T {
  if (!response || response.success !== true || typeof response.requestId !== 'string'
      || response.data === undefined || response.data === null) {
    throw new Error('Invalid API response');
  }
  return response.data;
}
