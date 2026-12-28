import { Component, ElementRef, ViewChild, computed, input, signal } from '@angular/core';
import { ProjectImage } from '../../models/project.model';

@Component({
  selector: 'app-image-lightbox',
  standalone: true,
  templateUrl: './image-lightbox.html',
  styleUrl: './image-lightbox.css',
})
export class ImageLightbox {
  readonly images = input.required<readonly ProjectImage[]>();
  readonly index = signal(0);
  readonly current = computed(() => this.images()[this.index()]);
  readonly failed = signal<ReadonlySet<string>>(new Set());
  @ViewChild('viewer', { static: true }) private viewer!: ElementRef<HTMLDialogElement>;
  private trigger?: HTMLElement;

  open(index: number, trigger: HTMLElement): void {
    if (!this.images()[index]) return;
    this.index.set(index);
    this.trigger = trigger;
    this.viewer.nativeElement.showModal();
  }

  step(delta: number): void {
    const count = this.images().length;
    if (count) this.index.update(index => (index + delta + count) % count);
  }

  key(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  markFailed(src: string): void {
    this.failed.update(previous => new Set([...previous, src]));
  }

  close(): void { this.viewer.nativeElement.close(); }
  restoreFocus(): void { this.trigger?.focus(); this.trigger = undefined; }
}
