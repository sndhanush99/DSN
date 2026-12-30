import { Component, input, output } from '@angular/core';
import type { LoadStatus } from './portfolio.store';

@Component({
  selector: 'app-load-state',
  standalone: true,
  template: `
    @if (status() === 'loading' || status() === 'idle') {
      <p role="status" class="load-message">Loading {{ label() }}…</p>
    } @else if (status() === 'error') {
      <div role="status" class="load-message">
        <p>Could not load {{ label() }}. Please try again.</p>
        <button type="button" (click)="retry.emit()">Retry</button>
      </div>
    }
  `,
  styles: `
    :host { display: contents; }
    .load-message { color: var(--color-muted, #a3a3a3); font-size: .9rem; padding: .65rem 0; }
    button { border: 1px solid currentColor; color: var(--color-foreground, #f5f5f5);
      padding: .4rem .8rem; border-radius: .4rem; margin-top: .4rem; cursor: pointer; }
  `,
})
export class LoadState {
  readonly status = input.required<LoadStatus>();
  readonly label = input('portfolio content');
  readonly retry = output<void>();
}
