import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DotCompanion } from './dot-companion';

const motion = vi.hoisted(() => ({
  context: vi.fn(),
  revert: vi.fn(),
  to: vi.fn(),
}));

vi.mock('gsap', () => {
  const timeline = () => {
    const chain = { to: vi.fn(), pause: vi.fn(), restart: vi.fn() };
    chain.to.mockReturnValue(chain);
    return chain;
  };
  motion.context.mockImplementation((callback: () => void) => {
    callback();
    return { revert: motion.revert };
  });
  return { gsap: { context: motion.context, timeline, to: motion.to } };
});

describe('DOT companion', () => {
  let fixture: ComponentFixture<DotCompanion>;
  let media: { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    motion.context.mockClear();
    motion.revert.mockClear();
    motion.to.mockClear();
    media = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', vi.fn(() => media));
    await TestBed.configureTestingModule({ imports: [DotCompanion] }).compileComponents();
    fixture = TestBed.createComponent(DotCompanion);
  });
  afterEach(() => {
    fixture.destroy();
    vi.unstubAllGlobals();
  });

  it('renders a decorative, keyboard-inert local SVG with reduced motion', () => {
    fixture.detectChanges();
    const svg: SVGSVGElement = fixture.nativeElement.querySelector('svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('focusable')).toBe('false');
    expect(svg.getAttribute('viewBox')).toBe('0 0 108 114');
    expect(svg.querySelector('rect[x="7"][width="94"][height="73"]')).not.toBeNull();
    expect(svg.querySelector('rect[fill="#101418"]')).not.toBeNull();
    expect(motion.context).not.toHaveBeenCalled();
  });

  it('animates only the active companion and reverts when paused', async () => {
    media.matches = false;
    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();
    expect(motion.context).not.toHaveBeenCalled();

    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
    await vi.waitFor(() => expect(motion.context).toHaveBeenCalledTimes(1));

    fixture.componentRef.setInput('paused', true);
    fixture.detectChanges();
    expect(motion.revert).toHaveBeenCalledTimes(1);
  });

  it('reacts to the system reduced-motion preference and removes its listener', async () => {
    media.matches = false;
    fixture.componentRef.setInput('mood', 'thinking');
    fixture.detectChanges();
    await vi.waitFor(() => expect(motion.to).toHaveBeenCalledTimes(2));

    const listener = media.addEventListener.mock.calls[0][1] as () => void;
    media.matches = true;
    listener();
    expect(motion.revert).toHaveBeenCalledTimes(1);
    // The registered callback is stable and removed by the component lifecycle.
    fixture.componentInstance.ngOnDestroy();
    expect(media.removeEventListener).toHaveBeenCalledWith('change', listener);
  });

  it('uses distinct monochrome ceramic gradient IDs for separate launcher and dialog instances', async () => {
    fixture.detectChanges();
    const other = TestBed.createComponent(DotCompanion);
    try {
      other.detectChanges();
      const firstIds = Array.from(fixture.nativeElement.querySelectorAll('defs [id]'))
        .map(node => (node as Element).id);
      const secondIds = Array.from(other.nativeElement.querySelectorAll('defs [id]'))
        .map(node => (node as Element).id);
      expect(firstIds.length).toBe(1);
      expect(secondIds.length).toBe(1);
      expect(firstIds.some(id => secondIds.includes(id))).toBe(false);
    } finally { other.destroy(); }
  });
});
