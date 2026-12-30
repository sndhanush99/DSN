import { DestroyRef, Injectable, inject, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type Observable } from 'rxjs';
import { PortfolioApi } from './portfolio.api';
import type { PortfolioEndpoints } from './portfolio.models';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export class DataResource<T> {
  private readonly state = signal<{ status: LoadStatus; data: T | null }>({
    status: 'idle', data: null,
  });
  readonly status = computed(() => this.state().status);
  readonly data = computed(() => this.state().data);

  constructor(
    private readonly fetchData: () => Observable<T>,
    private readonly destroyRef: DestroyRef,
  ) {}

  ensure(): this {
    if (this.status() === 'idle') this.load();
    return this;
  }

  retry(): void {
    if (this.status() === 'error') this.load();
  }

  private load(): void {
    this.state.set({ status: 'loading', data: null });
    this.fetchData().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => this.state.set({ status: 'ready', data }),
      error: () => this.state.set({ status: 'error', data: null }),
    });
  }
}

// One lazy request/cache per collection for the lifetime of the app. The
// projects collection already contains complete detail DTOs, including galleries.
@Injectable({ providedIn: 'root' })
export class PortfolioStore {
  private readonly api = inject(PortfolioApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly profile = this.resource('profile');
  readonly projects = this.resource('projects');
  readonly skills = this.resource('skills');
  readonly experience = this.resource('experience');
  readonly education = this.resource('education');
  readonly certifications = this.resource('certifications');

  private resource<K extends keyof PortfolioEndpoints>(endpoint: K): DataResource<PortfolioEndpoints[K]> {
    return new DataResource(() => this.api.get(endpoint), this.destroyRef);
  }
}
