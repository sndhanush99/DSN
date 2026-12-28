import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit, Component, ElementRef, OnDestroy,
  QueryList, ViewChild, ViewChildren, inject,
} from '@angular/core';
import type { gsap } from 'gsap';
import { MOTION_DURATION, MOTION_DISTANCE, MOTION_EASE, MOTION_STAGGER } from '../../animations/motion.config';
import { prefersReducedMotion } from '../../animations/motion.utils';
import { TECHNOLOGY_CATEGORIES } from './data/technologies.data';
import { TechnologyCard } from './components/technology-card/technology-card';

@Component({
  selector: 'app-toolkit',
  standalone: true,
  imports: [TechnologyCard],
  templateUrl: './toolkit.html',
  styleUrl: './toolkit.css',
})
export class Toolkit implements AfterViewInit, OnDestroy {
  @ViewChild('toolkitSection') private section!: ElementRef<HTMLElement>;
  @ViewChildren('revealTarget', { read: ElementRef })
  private targets!: QueryList<ElementRef<HTMLElement>>;

  readonly categories = TECHNOLOGY_CATEGORIES;
  private readonly document = inject(DOCUMENT);
  private observer?: IntersectionObserver;
  private context?: gsap.Context;
  private preference?: MediaQueryList;
  private version = 0;
  private destroyed = false;
  private readonly revealed = new WeakSet<HTMLElement>();

  ngAfterViewInit(): void {
    const view = this.document.defaultView;
    if (typeof view?.matchMedia === 'function') {
      this.preference = view.matchMedia('(prefers-reduced-motion: reduce)');
      this.preference.addEventListener?.('change', this.onPreferenceChange);
    }
    this.refreshMotion();
  }

  private readonly onPreferenceChange = (): void => {
    this.refreshMotion();
  };

  private refreshMotion(): void {
    this.stopMotion();
    if (this.destroyed || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;
    const version = this.version;
    this.observer = new IntersectionObserver(entries => {
      if (this.destroyed || version !== this.version) return;
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .map(entry => entry.target as HTMLElement);
      visible.forEach(target => this.observer?.unobserve(target));
      if (visible.length) void this.reveal(visible, version);
    }, { threshold: .12 });
    this.targets.forEach(({ nativeElement }) => {
      if (!this.revealed.has(nativeElement)) this.observer?.observe(nativeElement);
    });
  }

  private async reveal(targets: HTMLElement[], version: number): Promise<void> {
    try {
      const { gsap } = await import('gsap');
      if (this.destroyed || version !== this.version || prefersReducedMotion()) return;
      const section = this.section.nativeElement;
      const available = targets.filter(target => section.contains(target) && !this.revealed.has(target));
      if (!available.length) return;
      this.context ??= gsap.context(() => {}, section);
      this.context.add(() => {
        gsap.from(available, {
          y: MOTION_DISTANCE.small,
          opacity: .8,
          duration: MOTION_DURATION.normal,
          ease: MOTION_EASE.entrance,
          stagger: MOTION_STAGGER.fast,
          clearProps: 'opacity,transform',
        });
      });
      available.forEach(target => this.revealed.add(target));
    } catch {
      // Motion is optional; content stays visible without GSAP.
    }
  }

  private stopMotion(): void {
    this.version++;
    this.observer?.disconnect();
    this.observer = undefined;
    this.context?.revert();
    this.context = undefined;
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.preference?.removeEventListener?.('change', this.onPreferenceChange);
    this.stopMotion();
  }
}
