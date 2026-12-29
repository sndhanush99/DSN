import { describe, expect, it } from 'vitest';
import { portfolioData } from '../../src/modules/portfolio/portfolio.data.js';
import { StaticPortfolioRepository } from '../../src/modules/portfolio/portfolio.repository.js';
import { PortfolioService } from '../../src/modules/portfolio/portfolio.service.js';

describe('Portfolio repository and service', () => {
  it('returns a matching project from its unchanged frontend ID', async () => {
    const service = new PortfolioService(new StaticPortfolioRepository());
    expect((await service.getProject('sample-video')).id).toBe('sample-video');
  });

  it('returns a domain error for an unknown slug', async () => {
    const service = new PortfolioService(new StaticPortfolioRepository());
    await expect(service.getProject('missing-project')).rejects.toMatchObject({
      code: 'PROJECT_NOT_FOUND', status: 404
    });
  });

  it('returns defensive copies rather than mutable shared data', async () => {
    const repository = new StaticPortfolioRepository();
    const projects = await repository.listProjects();
    projects[0]!.title = 'Changed by caller';
    expect((await repository.listProjects())[0]?.title)
      .toBe(portfolioData.projects[0]?.title);
  });

  it('preserves chronological ordering independently of repository ordering', async () => {
    const repository = new StaticPortfolioRepository({
      ...portfolioData,
      education: [...portfolioData.education].reverse()
    });
    const service = new PortfolioService(repository);
    expect((await service.listEducation()).map((entry) => entry.id))
      .toEqual(['presidency-university', 'accord-school-12', 'accord-school-10']);
  });

  it('places current roles before historic roles', async () => {
    const repository = new StaticPortfolioRepository({
      ...portfolioData,
      experience: [
        { id: 'past-role', kind: 'professional', title: 'Past role', organization: 'Example', end: '2025' },
        { id: 'current-role', kind: 'professional', title: 'Current role', organization: 'Example', current: true }
      ]
    });
    const service = new PortfolioService(repository);
    expect((await service.listExperience()).map((entry) => entry.id))
      .toEqual(['current-role', 'past-role']);
  });
});
