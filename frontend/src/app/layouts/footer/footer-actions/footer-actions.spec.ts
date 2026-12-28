import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { FooterActions } from './footer-actions';
import { NavigationService } from '../../../core/navigation/navigation.service';

describe('FooterActions', () => {
  it('delegates Back to top to the shared navigation service', async () => {
    const navigate = vi.fn((event: MouseEvent) => event.preventDefault());
    await TestBed.configureTestingModule({
      imports:[FooterActions], providers:[{provide:NavigationService,useValue:{navigate}}],
    }).compileComponents();
    const fixture = TestBed.createComponent(FooterActions);
    fixture.detectChanges();
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.back-top');
    expect(link.getAttribute('href')).toBe('/#home');
    link.click();
    expect(navigate).toHaveBeenCalledWith(expect.any(MouseEvent), 'home');
  });
});
