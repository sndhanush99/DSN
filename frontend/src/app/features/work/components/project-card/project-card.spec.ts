import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProjectCard } from './project-card';
import { PortfolioProject } from '../../models/project.model';

const project: PortfolioProject = {
  id: 'test-project', title: 'Test project', category: 'development',
  description: 'A test-only project.', technologies: ['Angular', 'TypeScript'],
  featured: true, status: 'Test',
  thumbnail: { src: '/assets/test.webp', alt: 'Test screenshot', width: 640, height: 400 },
};

describe('ProjectCard', () => {
  let fixture: ComponentFixture<ProjectCard>;
  let root: HTMLElement;
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ProjectCard], providers: [provideRouter([])] }).compileComponents();
    fixture = TestBed.createComponent(ProjectCard);
    fixture.componentRef.setInput('project', project);
    fixture.detectChanges();
    await fixture.whenStable();
    root = fixture.nativeElement;
  });

  it('creates with its required input', () => expect(fixture.componentInstance).toBeTruthy());
  it('renders title', () => expect(root.querySelector('h3')?.textContent).toContain(project.title));
  it('renders description', () => expect(root.textContent).toContain(project.description));
  it('renders technology tags', () => expect(root.querySelectorAll('.tech-list li').length).toBe(2));
  it('has a descriptive accessible link', () => expect(root.querySelector('a')?.getAttribute('aria-label')).toBe('View Project: Test project'));
  it('links to the project detail route', () => expect(root.querySelector('a')?.getAttribute('href')).toBe('/work/software/test-project'));
  it('uses lazy loading', () => expect(root.querySelector('img')?.getAttribute('loading')).toBe('lazy'));
  it('uses descriptive image alternative text', () => expect(root.querySelector('img')?.getAttribute('alt')).toBe('Test screenshot'));
  it('shows fallback on image failure', () => {
    root.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(root.querySelector('.media-fallback')).not.toBeNull();
  });
  it('uses album route and label for photography', () => {
    fixture.componentRef.setInput('project', { ...project, category: 'photography' });
    fixture.detectChanges();
    expect(root.querySelector('a')?.getAttribute('href')).toBe('/work/photography/test-project');
    expect(root.querySelector('a')?.getAttribute('aria-label')).toContain('View Album');
  });
  it('uses video route and label for video editing', () => {
    fixture.componentRef.setInput('project', { ...project, category: 'video-editing' });
    fixture.detectChanges();
    expect(root.querySelector('a')?.getAttribute('href')).toBe('/work/video/test-project');
    expect(root.querySelector('.play-mark')).not.toBeNull();
  });
});
