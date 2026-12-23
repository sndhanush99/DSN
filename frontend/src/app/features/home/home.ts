import {
  Component,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  inject,
} from '@angular/core';

import { gsap } from 'gsap';

import {
  heroEntrancePreset,
} from '../../animations/animation.presets';

import {
  prefersReducedMotion,
} from '../../animations/motion.utils';

import { NavigationService } from '../../core/navigation/navigation.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements AfterViewInit, OnDestroy {
  private readonly navigation = inject(NavigationService);

  @ViewChild('hero')
  private hero!: ElementRef<HTMLElement>;

  @ViewChild('homeSection')
  private homeSection!: ElementRef<HTMLElement>;

  private animationContext?: gsap.Context;

  private unregisterSection?: () => void;

  ngAfterViewInit(): void {
    this.unregisterSection = this.navigation.registerSection(
      'home',
      this.homeSection.nativeElement,
    );

    if (prefersReducedMotion()) {
      return;
    }

    this.animationContext = gsap.context(() => {
      gsap.from(
        '.hero-item',
        heroEntrancePreset(),
      );
    }, this.hero.nativeElement);
  }

  ngOnDestroy(): void {
    this.animationContext?.revert();
    this.unregisterSection?.();
  }
}