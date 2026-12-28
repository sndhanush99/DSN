import { PortfolioGroup, PortfolioProject, projectGroup } from '../models/project.model';
import { SOFTWARE_PROJECTS } from './projects.data';
import { PHOTOGRAPHY_PROJECTS } from './photography.data';
import { VIDEO_PROJECTS } from './video.data';

export const PORTFOLIO_PROJECTS: readonly PortfolioProject[] = [
  ...SOFTWARE_PROJECTS, ...PHOTOGRAPHY_PROJECTS, ...VIDEO_PROJECTS,
];

export function projectsFor(group: PortfolioGroup): readonly PortfolioProject[] {
  return PORTFOLIO_PROJECTS.filter(project => projectGroup(project.category) === group);
}

export function featuredFor(group: PortfolioGroup): readonly PortfolioProject[] {
  const items = projectsFor(group);
  return [...items.filter(item => item.featured), ...items.filter(item => !item.featured)].slice(0, 3);
}

export function projectFor(group: PortfolioGroup, id: string | null): PortfolioProject | undefined {
  return projectsFor(group).find(project => project.id === id);
}
