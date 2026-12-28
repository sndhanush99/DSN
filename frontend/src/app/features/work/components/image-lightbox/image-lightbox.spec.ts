import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ImageLightbox } from './image-lightbox';
import { ProjectImage } from '../../models/project.model';

const images: readonly ProjectImage[] = [
  { src: '/test-one.webp', alt: 'First test image', width: 640, height: 480 },
  { src: '/test-two.webp', alt: 'Second test image', width: 640, height: 480 },
];

describe('ImageLightbox', () => {
  let fixture: ComponentFixture<ImageLightbox>;
  let root: HTMLElement;
  let dialog: HTMLDialogElement;
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ImageLightbox] }).compileComponents();
    fixture = TestBed.createComponent(ImageLightbox);
    fixture.componentRef.setInput('images', images);
    fixture.detectChanges();
    root = fixture.nativeElement;
    dialog = root.querySelector('dialog')!;
    Object.defineProperty(dialog, 'showModal', { configurable: true, value: vi.fn(() => dialog.setAttribute('open','')) });
    Object.defineProperty(dialog, 'close', { configurable: true, value: vi.fn(() => {
      dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close'));
    }) });
  });
  it('renders one thumbnail per image', () => expect(root.querySelectorAll('.image-button').length).toBe(2));
  it('opens the selected image', () => {
    root.querySelectorAll<HTMLButtonElement>('.image-button')[1].click();
    fixture.detectChanges();
    expect(dialog.open).toBe(true);
    expect(fixture.componentInstance.current()?.alt).toBe('Second test image');
  });
  it('wraps next and previous indexes', () => {
    fixture.componentInstance.step(-1);
    expect(fixture.componentInstance.index()).toBe(1);
    fixture.componentInstance.step(1);
    expect(fixture.componentInstance.index()).toBe(0);
  });
  it('responds to arrow keys', () => {
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(fixture.componentInstance.index()).toBe(1);
  });
  it('closes the dialog and restores focus', () => {
    const trigger = root.querySelector<HTMLButtonElement>('.image-button')!;
    const focus = vi.spyOn(trigger, 'focus');
    trigger.click();
    fixture.componentInstance.close();
    expect(dialog.open).toBe(false);
    expect(focus).toHaveBeenCalled();
  });
  it('tracks failed images', () => {
    fixture.componentInstance.markFailed(images[0].src);
    fixture.detectChanges();
    expect(root.querySelector('.unavailable')).not.toBeNull();
  });
});
