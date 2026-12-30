import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  Router, provideRouter, NavigationCancel, NavigationCancellationCode,
  NavigationEnd, NavigationError, NavigationSkipped, NavigationSkippedCode,
} from '@angular/router';
import { App, isStartupTerminal } from './app';

@Component({ standalone: true, template: '<p>Portfolio route ready.</p>' })
class TestPage {}

describe('App startup', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([
        { path: '', component: TestPage },
        { path: 'work', component: TestPage },
      ])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the router outlet and a non-interactive startup surface before initial navigation', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('router-outlet')).not.toBeNull();
    expect(root.querySelector('.dsn-startup [role="status"]')?.textContent).toContain('Loading portfolio');
    expect(root.querySelector('.app-content')?.hasAttribute('inert')).toBe(true);
    expect(root.querySelector('app-cursor-glow')).toBeNull();
  });

  it('releases the startup surface as soon as the first route resolves and never repeats it on navigation', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.dsn-startup')).toBeNull();
    expect(root.querySelector('.app-content')?.hasAttribute('inert')).toBe(false);
    expect(root.querySelector('app-cursor-glow')).not.toBeNull();
    expect(root.textContent).toContain('Portfolio route ready.');
    await router.navigateByUrl('/work');
    fixture.detectChanges();
    expect(root.querySelector('.dsn-startup')).toBeNull();
  });

  it('treats route failures and non-redirect cancellations as terminal, but waits for redirects', () => {
    expect(isStartupTerminal(new NavigationEnd(1, '/', '/'))).toBe(true);
    expect(isStartupTerminal(new NavigationError(1, '/', new Error('test')))).toBe(true);
    expect(isStartupTerminal(new NavigationSkipped(1, '/', 'same URL', NavigationSkippedCode.IgnoredSameUrlNavigation))).toBe(true);
    expect(isStartupTerminal(new NavigationCancel(1, '/', 'redirect', NavigationCancellationCode.Redirect))).toBe(false);
    expect(isStartupTerminal(new NavigationCancel(1, '/', 'superseded', NavigationCancellationCode.SupersededByNewNavigation))).toBe(false);
    expect(isStartupTerminal(new NavigationCancel(1, '/', 'guard rejected', NavigationCancellationCode.GuardRejected))).toBe(true);
  });
});
