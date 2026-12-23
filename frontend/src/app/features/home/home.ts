
import {
  Component,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
} from '@angular/core';

import { gsap } from 'gsap';

import {
  heroEntrancePreset,
} from '../../animations/animation.presets';

import {
  prefersReducedMotion,
} from '../../animations/motion.utils';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements AfterViewInit, OnDestroy {
  @ViewChild('hero')
  private hero!: ElementRef<HTMLElement>;

  private animationContext?: gsap.Context;

  ngAfterViewInit(): void {
    if (prefersReducedMotion()) {
      return;
    }

    this.animationContext = gsap.context(() => {
      gsap.from(
        '.hero-item',
        heroEntrancePreset()
      );
    }, this.hero.nativeElement);
  }

  ngOnDestroy(): void {
    this.animationContext?.revert();
  }
}
