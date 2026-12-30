import { providePortfolioFixtures } from '../../core/api/portfolio.fixtures';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { provideRouter } from '@angular/router';

import { vi } from 'vitest';

import { Work } from './work';

import {
  NavigationService,
} from '../../core/navigation/navigation.service';

describe('Work', () => {

  let fixture: ComponentFixture<Work>;

  let root: HTMLElement;

  const unregisterSection = vi.fn();

  const navigation = {
    registerSection: vi.fn(() => unregisterSection),
  };

  beforeEach(async () => {

    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [Work],
      providers: [
        providePortfolioFixtures(),
        provideRouter([]),
        {
          provide: NavigationService,
          useValue: navigation,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Work);

    fixture.detectChanges();

    await fixture.whenStable();

    root = fixture.nativeElement;

  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the Work section', () => {
    expect(root.querySelector('#work')).not.toBeNull();
  });

  it('should render three portfolio rows', () => {
    expect(
      root.querySelectorAll('.portfolio-row').length,
    ).toBe(3);
  });

  it('should render Software Development', () => {
    expect(
      root.querySelector('#work-software')?.textContent,
    ).toContain('Software Development');
  });

  it('should render Photography', () => {
    expect(
      root.querySelector('#work-photography')?.textContent,
    ).toContain('Photography');
  });

  it('should render Video Editing', () => {
    expect(
      root.querySelector('#work-video')?.textContent,
    ).toContain('Video Editing');
  });

  it('should limit each category to three featured cards', () => {

    root.querySelectorAll('.portfolio-row').forEach(row => {

      expect(
        row.querySelectorAll('app-project-card').length,
      ).toBeLessThanOrEqual(3);

    });

  });

  it('should link to the software portfolio', () => {
    expect(
      root.querySelector('a[href="/work/software"]'),
    ).not.toBeNull();
  });

  it('should link to the photography portfolio', () => {
    expect(
      root.querySelector('a[href="/work/photography"]'),
    ).not.toBeNull();
  });

  it('should link to the video portfolio', () => {
    expect(
      root.querySelector('a[href="/work/video"]'),
    ).not.toBeNull();
  });

  it('should register the Work section', () => {

    expect(navigation.registerSection).toHaveBeenCalledWith(
      'work',
      root.querySelector('#work'),
    );

  });

  it('should call the returned cleanup function on destruction', () => {

    fixture.destroy();

    expect(unregisterSection).toHaveBeenCalledTimes(1);

  });

});