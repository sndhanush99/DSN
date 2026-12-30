import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CursorGlow } from './cursor-glow';

const motion = vi.hoisted(() => ({
  set: vi.fn(),
  quickTo: vi.fn(),
  moveX: vi.fn(),
  moveY: vi.fn(),
  kill: vi.fn(),
}));

vi.mock('gsap', () => ({
  gsap: {
    set: motion.set,
    quickTo: motion.quickTo.mockImplementation((_target: unknown, property: string) =>
      Object.assign(property === 'x' ? motion.moveX : motion.moveY, { tween: { kill: motion.kill } })),
  },
}));

describe('Cursor glow', () => {
  let fixture: ComponentFixture<CursorGlow>;
  let pointer: { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> };
  let reduced: typeof pointer;

  beforeEach(async () => {
    vi.clearAllMocks();
    pointer = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    reduced = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', vi.fn((query: string) => query.includes('prefers-reduced-motion') ? reduced : pointer));
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    await TestBed.configureTestingModule({ imports: [CursorGlow] }).compileComponents();
    fixture = TestBed.createComponent(CursorGlow);
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function move(x: number, y: number, pointerType = 'mouse', target: EventTarget = window): void {
    const event = new MouseEvent('pointermove', { clientX: x, clientY: y, bubbles: true });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    target.dispatchEvent(event);
  }

  it('is decorative and stays inactive for reduced motion', () => {
    reduced.matches = true;
    fixture.detectChanges();
    move(100, 200);
    const glow = fixture.nativeElement.querySelector('.cursor-glow');
    expect(glow.getAttribute('aria-hidden')).toBe('true');
    expect(glow.classList.contains('cursor-visible')).toBe(false);
    expect(motion.set).not.toHaveBeenCalled();
  });

  it('does not enable for coarse pointers', () => {
    pointer.matches = false;
    fixture.detectChanges();
    move(100, 200);
    expect(motion.set).not.toHaveBeenCalled();
  });

  it('follows a mouse smoothly, intensifies over controls and hides for touch', async () => {
    fixture.detectChanges();
    // Dynamic GSAP import is asynchronous: wait for the installed passive listener.
    await vi.waitFor(() => {
      move(100, 200);
      expect(motion.set).toHaveBeenCalled();
    });
    const glow = fixture.nativeElement.querySelector('.cursor-glow');
    expect(glow.classList.contains('cursor-visible')).toBe(true);
    move(120, 210);
    expect(motion.moveX).toHaveBeenCalledWith(120);
    expect(motion.moveY).toHaveBeenCalledWith(210);

    const button = document.createElement('button');
    document.body.append(button);
    try {
      move(130, 220, 'mouse', button);
      expect(glow.classList.contains('cursor-active')).toBe(true);
    } finally { button.remove(); }

    move(140, 230, 'touch');
    expect(glow.classList.contains('cursor-visible')).toBe(false);
    expect(motion.kill).toHaveBeenCalled();
  });

  it('removes listeners and kills tweens when motion preference changes', async () => {
    fixture.detectChanges();
    await vi.waitFor(() => {
      move(100, 200);
      expect(motion.set).toHaveBeenCalled();
    });
    reduced.matches = true;
    const listener = reduced.addEventListener.mock.calls[0][1] as () => void;
    listener();
    const glow = fixture.nativeElement.querySelector('.cursor-glow');
    expect(glow.classList.contains('cursor-visible')).toBe(false);
    expect(motion.kill).toHaveBeenCalled();
    motion.set.mockClear();
    move(150, 260);
    expect(motion.set).not.toHaveBeenCalled();
    fixture.destroy();
    expect(reduced.removeEventListener).toHaveBeenCalledWith('change', listener);
  });
});
