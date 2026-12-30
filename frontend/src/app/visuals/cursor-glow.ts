import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject } from '@angular/core';
import type { gsap } from 'gsap';

@Component({
  selector: 'app-cursor-glow',
  standalone: true,
  template: '<div #glow class="cursor-glow" aria-hidden="true"><div class="cursor-glow-core"></div></div>',
  styleUrl: './cursor-glow.css',
  host: { 'aria-hidden': 'true' },
})
export class CursorGlow implements AfterViewInit, OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly zone = inject(NgZone);
  @ViewChild('glow', { static: true }) private glow!: ElementRef<HTMLElement>;

  private pointer?: MediaQueryList;
  private reduced?: MediaQueryList;
  private motion?: typeof gsap;
  private xTo?: ReturnType<typeof gsap.quickTo>;
  private yTo?: ReturnType<typeof gsap.quickTo>;
  private started = false;
  private alive = false;
  private version = 0;

  ngAfterViewInit(): void {
    const view = this.document.defaultView;
    if (!view || typeof view.matchMedia !== 'function') return;
    this.alive = true;
    this.zone.runOutsideAngular(() => {
      this.pointer = view.matchMedia('(hover: hover) and (pointer: fine)');
      this.reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
      this.pointer.addEventListener?.('change', this.onPreference);
      this.reduced.addEventListener?.('change', this.onPreference);
      void this.sync();
    });
  }

  private readonly onPreference = (): void => { void this.sync(); };

  private async sync(): Promise<void> {
    const version = ++this.version;
    const view = this.document.defaultView;
    const enabled = this.alive && !!view && this.pointer?.matches === true && this.reduced?.matches === false;
    if (!enabled) {
      this.stop();
      return;
    }
    if (this.started) return;
    try {
      const { gsap } = await import('gsap');
      if (!this.alive || version !== this.version || this.pointer?.matches !== true || this.reduced?.matches !== false) return;
      this.motion = gsap;
      this.started = true;
      view!.addEventListener('pointermove', this.onMove, { passive: true });
      view!.addEventListener('pointerout', this.onLeave, { passive: true });
      view!.addEventListener('blur', this.hide);
      this.document.addEventListener('visibilitychange', this.hide);
    } catch {
      // Decorative enhancement must never block application interaction.
      if (version === this.version) this.stop();
    }
  }

  private readonly onMove = (event: PointerEvent): void => {
    if (!this.started || !this.motion || event.pointerType !== 'mouse' ||
        this.document.hidden || this.document.querySelector('dialog[open]')) {
      this.hide();
      return;
    }
    const element = this.glow.nativeElement;
    if (!this.xTo || !this.yTo) {
      this.motion.set(element, { x: event.clientX, y: event.clientY });
      this.xTo = this.motion.quickTo(element, 'x', { duration: .28, ease: 'power3.out' });
      this.yTo = this.motion.quickTo(element, 'y', { duration: .28, ease: 'power3.out' });
    } else {
      this.xTo(event.clientX);
      this.yTo(event.clientY);
    }
    const target = event.target;
    const interactive = target instanceof Element &&
      !!target.closest('a[href], button:not(:disabled), input, textarea, select, summary, [role="button"]');
    element.classList.toggle('cursor-active', interactive);
    element.classList.add('cursor-visible');
  };

  private readonly onLeave = (event: PointerEvent): void => {
    if (event.relatedTarget === null) this.hide();
  };

  private readonly hide = (): void => {
    this.xTo?.tween.kill();
    this.yTo?.tween.kill();
    this.xTo = undefined;
    this.yTo = undefined;
    this.glow?.nativeElement.classList.remove('cursor-visible', 'cursor-active');
  };

  private stop(): void {
    const view = this.document.defaultView;
    view?.removeEventListener('pointermove', this.onMove);
    view?.removeEventListener('pointerout', this.onLeave);
    view?.removeEventListener('blur', this.hide);
    this.document.removeEventListener('visibilitychange', this.hide);
    this.started = false;
    this.hide();
    this.motion = undefined;
  }

  ngOnDestroy(): void {
    this.alive = false;
    this.version++;
    this.pointer?.removeEventListener?.('change', this.onPreference);
    this.reduced?.removeEventListener?.('change', this.onPreference);
    this.stop();
  }
}
