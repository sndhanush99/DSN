
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Footer } from './footer';

describe('Footer', () => {

  let component: Footer;
  let fixture: ComponentFixture<Footer>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();

  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should use the current year', () => {
    expect(component.currentYear)
      .toBe(new Date().getFullYear());
  });

  it('should display the portfolio branding', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent)
      .toContain('Beyond the Code');
  });

  it('should display the copyright year', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent)
      .toContain(String(component.currentYear));
  });

});
