import { Component, OnDestroy, inject, signal } from '@angular/core';
import {
  Router, RouterOutlet, NavigationEnd, NavigationError, NavigationCancel,
  NavigationCancellationCode, NavigationSkipped, type Event as RouterEvent,
} from '@angular/router';
import type { Subscription } from 'rxjs';
import { CursorGlow } from './visuals/cursor-glow';

export function isStartupTerminal(event: RouterEvent): boolean {
  if (event instanceof NavigationEnd || event instanceof NavigationError || event instanceof NavigationSkipped) return true;
  return event instanceof NavigationCancel &&
    event.code !== NavigationCancellationCode.Redirect &&
    event.code !== NavigationCancellationCode.SupersededByNewNavigation;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CursorGlow],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  private readonly router = inject(Router);
  readonly starting = signal(!this.router.navigated);
  private navigation?: Subscription;

  constructor() {
    // Only gate the initial route. Portfolio API loading/error states remain
    // owned by each page; the introduction must not delay data or Gemini.
    if (this.starting()) {
      this.navigation = this.router.events.subscribe(event => {
        if (isStartupTerminal(event)) {
          this.starting.set(false);
          this.navigation?.unsubscribe();
        }
      });
    }
  }

  ngOnDestroy(): void {
    this.navigation?.unsubscribe();
  }
}
