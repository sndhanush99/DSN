import { providePortfolioFixtures } from '../../../core/api/portfolio.fixtures';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { LearningPage } from './learning-page';
import { EDUCATION, CERTIFICATIONS } from '../data/experience.data';

describe('Learning pages', () => {
  beforeEach(() => {
    const pages = routes[0].children!.filter(route => route.path === 'education' || route.path === 'certifications');
    TestBed.configureTestingModule({ providers: [providePortfolioFixtures(), provideRouter(pages)] });
  });

  it('loads the education route and shows each education entry', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/education', LearningPage);
    const page = harness.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toBe('Education');
    expect(page.querySelectorAll('.timeline-item').length).toBe(EDUCATION.length);
    for (const entry of EDUCATION) expect(page.textContent).toContain(entry.title);
   expect(
  page.querySelector('a[href="/#experience"]')
).not.toBeNull();
    expect(page.querySelector('#timeline-certification')).toBeNull();
  });

  it('loads the certifications route and shows each certification entry', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/certifications', LearningPage);
    const page = harness.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toBe('Certifications');
    expect(page.querySelectorAll('.timeline-item').length).toBe(CERTIFICATIONS.length);
    for (const entry of CERTIFICATIONS) expect(page.textContent).toContain(entry.title);
    expect(page.querySelector('#timeline-education')).toBeNull();
  });

  it('switches between the two routes without displaying stale data', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/education', LearningPage);
    await harness.navigateByUrl('/certifications', LearningPage);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Certifications');
  });
});
