import {
  AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild,
} from '@angular/core';
import type { gsap } from 'gsap';

export type DotMood = 'idle' | 'wave' | 'thinking' | 'happy';
let nextPaintId = 0;

@Component({
  selector: 'app-dot-companion',
  standalone: true,
  templateUrl: './dot-companion.html',
  styleUrl: './dot-companion.css',
  host: { 'aria-hidden': 'true', '[class.dot-thinking]': "mood === 'thinking'", '[class.dot-paused]': 'paused' },
})
export class DotCompanion implements AfterViewInit, OnChanges, OnDestroy {
  @Input() active = true;
  @Input() paused = false;
  @Input() mood: DotMood = 'idle';

  // Both launcher and dialog are mounted: each SVG needs unique paint-server IDs.
  readonly paintId = 'ceramic-dot-' + ++nextPaintId;

  @ViewChild('robot', { static: true }) private robot!: ElementRef<SVGSVGElement>;
  private ready = false;
  private media?: MediaQueryList;
  private context?: gsap.Context;
  private version = 0;

  private readonly onMotionChange = (): void => { void this.animate(); };

  ngAfterViewInit(): void {
    this.ready = true;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.media = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.media.addEventListener?.('change', this.onMotionChange);
    }
    void this.animate();
  }

  ngOnChanges(): void {
    if (this.ready) void this.animate();
  }

  private async animate(): Promise<void> {
    const version = ++this.version;
    this.context?.revert();
    this.context = undefined;
    // Keep the decorative robot static when hidden, paused or reduced motion is requested.
    if (!this.ready || !this.active || this.paused || !this.media || this.media.matches) return;

    try {
      const { gsap } = await import('gsap');
      if (!this.ready || version !== this.version || !this.active || this.paused || this.media?.matches !== false) return;

      const svg = this.robot.nativeElement;
      this.context = gsap.context(() => {
        const body = svg.querySelector('.dot-body')!;
        const eyes = svg.querySelector('.dot-eyes')!;
        const hand = svg.querySelector('.dot-wave-arm')!;
        const indicator = svg.querySelector('.dot-chest-light')!;

        const idle = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
        idle.to(body, { y: -1.8, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
          .to(eyes, { scaleY: .12, transformOrigin: 'center', duration: .08, yoyo: true, repeat: 1 }, 2.2);

        if (this.mood === 'wave') {
          gsap.timeline({ repeat: 1, repeatDelay: .15 })
            .to(hand, { rotation: -38, svgOrigin: '88 73', duration: .22, ease: 'power2.out' })
            .to(hand, { rotation: -12, duration: .18, yoyo: true, repeat: 3 })
            .to(hand, { rotation: 0, duration: .22 });
        } else if (this.mood === 'thinking') {
          gsap.to(indicator, { opacity: .3, duration: .65, yoyo: true, repeat: -1, ease: 'sine.inOut' });
          gsap.to(eyes, { x: 2, duration: .8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
        } else if (this.mood === 'happy') {
          idle.pause();
          gsap.timeline({ onComplete: () => idle.restart() })
            .to(body, { y: -5, duration: .18, ease: 'power2.out' })
            .to(body, { y: 0, duration: .35, ease: 'back.out(1.4)' });
        }
      }, svg);
    } catch {
      // An unavailable animation bundle must never prevent the chat from opening.
      if (version === this.version) {
        this.context?.revert();
        this.context = undefined;
      }
    }
  }

  ngOnDestroy(): void {
    this.ready = false;
    this.version++;
    this.media?.removeEventListener?.('change', this.onMotionChange);
    this.context?.revert();
  }
}
