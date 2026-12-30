import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PortfolioStore } from './portfolio.store';
import { PORTFOLIO_FIXTURES } from './portfolio.fixtures';

describe('PortfolioStore HTTP integration', () => {
  let store: PortfolioStore;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(PortfolioStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('deduplicates homepage and detail requests and caches the full DTO', () => {
    const first = store.projects.ensure();
    const second = store.projects.ensure();
    expect(first).toBe(second);
    expect(first.status()).toBe('loading');
    http.expectOne('/api/v1/projects').flush({ success: true, data: PORTFOLIO_FIXTURES.projects, requestId: 'test' });
    expect(first.data()).toEqual(PORTFOLIO_FIXTURES.projects);
    expect(first.status()).toBe('ready');
    store.projects.ensure();
    http.expectNone('/api/v1/projects');
  });

  it('supports error, explicit retry and a genuine empty collection', () => {
    const resource = store.skills.ensure();
    http.expectOne('/api/v1/skills').flush({}, { status: 503, statusText: 'Unavailable' });
    expect(resource.status()).toBe('error');
    expect(resource.data()).toBeNull();
    resource.retry();
    http.expectOne('/api/v1/skills').flush({ success: true, data: [], requestId: 'test' });
    expect(resource.status()).toBe('ready');
    expect(resource.data()).toEqual([]);
  });

  it('rejects an invalid response envelope', () => {
    const resource = store.profile.ensure();
    http.expectOne('/api/v1/profile').flush({ unexpected: true });
    expect(resource.status()).toBe('error');
  });

  it('loads each of the three timeline collections independently', () => {
    for (const endpoint of ['experience', 'education', 'certifications'] as const) {
      const resource = store[endpoint].ensure();
      http.expectOne('/api/v1/' + endpoint).flush({
        success: true, requestId: 'test', data: PORTFOLIO_FIXTURES[endpoint],
      });
      expect(resource.data()).toEqual(PORTFOLIO_FIXTURES[endpoint]);
    }
  });
});
