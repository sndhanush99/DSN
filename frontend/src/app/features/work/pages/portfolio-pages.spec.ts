import { providePortfolioFixtures } from '../../../core/api/portfolio.fixtures';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PORTFOLIO_ROUTES } from '../portfolio.routes';
import { PortfolioList } from './portfolio-list';
import { PortfolioDetail } from './portfolio-detail';

describe('Portfolio routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [providePortfolioFixtures(), provideRouter([{ path: 'work', children: PORTFOLIO_ROUTES }])],
    });
  });

  it('loads the software list', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work/software', PortfolioList);
    expect(harness.routeNativeElement?.textContent).toContain('DSN — Beyond the Code');
  });
  it('loads photography', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work/photography', PortfolioList);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Through my lens');
  });
  it('loads video', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work/video', PortfolioList);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Stories in motion');
  });
  it('loads the actual project details', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work/software/dsn-beyond-the-code', PortfolioDetail);
    const page = harness.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toContain('DSN — Beyond the Code');
    expect(page.textContent).toContain('Technical Architecture');
  });
  it('shows repository link safely but no missing live link', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work/software/dsn-beyond-the-code', PortfolioDetail);
    const page = harness.routeNativeElement!;
    const repository = page.querySelector<HTMLAnchorElement>('a[href="https://github.com/sndhanush99/DSN"]');
    expect(repository?.getAttribute('target')).toBe('_blank');
    expect(repository?.getAttribute('rel')).toContain('noopener');
    expect(page.textContent).not.toContain('Open Project');
  });
  it('handles invalid project IDs', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work/software/nonexistent', PortfolioDetail);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Project not found');
  });
  it('handles a photo detail URL without a published item', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work/photography/not-published', PortfolioDetail);
    expect(harness.routeNativeElement?.textContent).toContain('Project not found');
  });
  it('handles a video detail URL without a published item', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work/video/not-published', PortfolioDetail);
    expect(harness.routeNativeElement?.textContent).toContain('Project not found');
  });
  it('redirects the work index to software', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/work', PortfolioList);
    expect(harness.routeNativeElement?.textContent).toContain('Built with purpose');
  });
});
