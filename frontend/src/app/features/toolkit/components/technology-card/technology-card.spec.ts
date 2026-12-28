import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TechnologyCard } from './technology-card';
import { TechnologyCategory } from '../../models/technology.model';

const category: TechnologyCategory = {
  id: 'test', title: 'Test Tools',
  technologies: [
    { id: 'one', name: 'Angular', stage: 'used' },
    { id: 'two', name: 'Test Planned Tool', stage: 'planned' },
  ],
};

describe('TechnologyCard', () => {
  let fixture: ComponentFixture<TechnologyCard>;
  let root: HTMLElement;
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TechnologyCard] }).compileComponents();
    fixture = TestBed.createComponent(TechnologyCard);
    fixture.componentRef.setInput('category', category);
    fixture.detectChanges();
    await fixture.whenStable();
    root = fixture.nativeElement;
  });
  it('creates with a required category input', () => expect(fixture.componentInstance).toBeTruthy());
  it('renders the category title', () => expect(root.querySelector('h3')?.textContent?.trim()).toBe(category.title));
  it('renders both technology names', () => {
    expect(root.querySelectorAll('.technology-chip').length).toBe(2);
    expect(root.textContent).toContain('Angular');
    expect(root.textContent).toContain('Test Planned Tool');
  });
  it('labels used and planned stages separately', () => {
    expect(root.querySelector('ul[aria-label="Used in projects or practice"]')).not.toBeNull();
    expect(root.querySelector('ul[aria-label="Planned"]')).not.toBeNull();
  });
  it('does not render an empty learning group', () => expect(root.querySelector('ul[aria-label="Learning"]')).toBeNull());
  it('has an accessible category heading association', () => {
    expect(root.querySelector('article')?.getAttribute('aria-labelledby')).toBe(root.querySelector('h3')?.id);
  });
  it('uses no fictitious progress bars or fake interactive controls', () => {
    expect(root.querySelector('progress, [role="progressbar"], button, a')).toBeNull();
  });
});
