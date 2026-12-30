import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, timeout, type Observable } from 'rxjs';
import { API_BASE, unwrap, type ApiEnvelope } from './api.config';
import type { PortfolioEndpoints } from './portfolio.models';

@Injectable({ providedIn: 'root' })
export class PortfolioApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);

  get<K extends keyof PortfolioEndpoints>(endpoint: K): Observable<PortfolioEndpoints[K]> {
    return this.http.get<ApiEnvelope<PortfolioEndpoints[K]>>(
      this.base + '/' + endpoint,
    ).pipe(timeout(15000), map(response => {
      const data = unwrap(response);
      if (endpoint !== 'profile' && !Array.isArray(data)) {
        throw new Error('Invalid portfolio collection');
      }
      if (endpoint === 'profile' && (
        typeof data !== 'object' || Array.isArray(data) ||
        !('about' in data) || !('images' in data) || !('roles' in data)
      )) {
        throw new Error('Invalid profile response');
      }
      return data;
    }));
  }
}
