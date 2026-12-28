import { featuredFor, projectFor, projectsFor, PORTFOLIO_PROJECTS } from './portfolio.data';
import { externalUrl, projectGroup } from '../models/project.model';

describe('Portfolio data', () => {
  it('preserves unique project IDs', () => expect(new Set(PORTFOLIO_PROJECTS.map(item => item.id)).size).toBe(PORTFOLIO_PROJECTS.length));
  it('groups development under software', () => expect(projectGroup('development')).toBe('software'));
  it('groups AI/ML under software', () => expect(projectGroup('ai-ml')).toBe('software'));
  it('groups photography separately', () => expect(projectGroup('photography')).toBe('photography'));
  it('groups video separately', () => expect(projectGroup('video-editing')).toBe('video'));
  it('caps featured projects at three', () => expect(featuredFor('software').length).toBeLessThanOrEqual(3));
  it('finds a project by group and ID', () => expect(projectFor('software','dsn-beyond-the-code')?.title).toBe('DSN — Beyond the Code'));
  it('rejects a wrong group', () => expect(projectFor('video','dsn-beyond-the-code')).toBeUndefined());
  it('returns undefined for missing projects', () => expect(projectFor('software','unknown')).toBeUndefined());
  it('retains all software projects in the list', () => expect(projectsFor('software').length).toBeGreaterThanOrEqual(featuredFor('software').length));
  it('accepts HTTPS URLs', () => expect(externalUrl('https://example.com/project')).toBe('https://example.com/project'));
  it('rejects unsafe schemes and placeholders', () => {
    for (const value of ['javascript:alert(1)', '#', 'http://example.com', 'not-a-link', undefined]) expect(externalUrl(value)).toBeNull();
  });
});
