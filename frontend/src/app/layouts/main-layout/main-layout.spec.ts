
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { MainLayout } from './main-layout';

describe('MainLayout', () => {

  let component: MainLayout;
  let fixture: ComponentFixture<MainLayout>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(MainLayout);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();

  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the header', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(
      compiled.querySelector('app-header')
    ).not.toBeNull();
  });

  it('should render the router outlet', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(
      compiled.querySelector('router-outlet')
    ).not.toBeNull();
  });

  it('should render the footer', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(
      compiled.querySelector('app-footer')
    ).not.toBeNull();
  });

});
