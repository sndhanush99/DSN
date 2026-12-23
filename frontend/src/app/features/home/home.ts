
import {
  Component,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild
} from '@angular/core';

import { gsap } from 'gsap';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements AfterViewInit, OnDestroy {

  @ViewChild('hero')
  private hero!: ElementRef<HTMLElement>;

  private animationContext?: gsap.Context;

  ngAfterViewInit(): void {

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    this.animationContext = gsap.context(() => {

      gsap.from('.hero-item', {
        opacity: 0,
        y: 40,
        duration: 1,
        stagger: 0.2,
        ease: 'power3.out'
      });

    }, this.hero.nativeElement);

  }

  ngOnDestroy(): void {
    this.animationContext?.revert();
  }

}
