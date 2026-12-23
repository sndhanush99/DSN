
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Header } from './header';

describe('Header', () => {

  let component: Header;
  let fixture: ComponentFixture<Header>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();

  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should keep the mobile menu closed initially', () => {
    expect(component.menuOpen()).toBe(false);
  });

  it('should open the mobile menu', () => {
    component.toggleMenu();

    expect(component.menuOpen()).toBe(true);
  });

  it('should toggle the mobile menu closed', () => {
    component.toggleMenu();
    component.toggleMenu();

    expect(component.menuOpen()).toBe(false);
  });

  it('should close the mobile menu', () => {
    component.toggleMenu();
    component.closeMenu();

    expect(component.menuOpen()).toBe(false);
  });

  it('should update the menu when the button is clicked', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const button = compiled.querySelector('button')!;

    button.click();
    fixture.detectChanges();

    expect(component.menuOpen()).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

});
