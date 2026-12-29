import { AppError } from '../../utils/app-error.js';
import type { PortfolioRepository } from './portfolio.repository.js';
import type { TimelineEntry } from './portfolio.schema.js';

function chronological<T extends TimelineEntry>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) =>
    Number(!!b.current) - Number(!!a.current) ||
    (b.start ?? b.end ?? '').localeCompare(a.start ?? a.end ?? '')
  );
}

export class PortfolioService {
  private readonly repository: PortfolioRepository;

  constructor(repository: PortfolioRepository) {
    this.repository = repository;
  }

  getProfile() {
    return this.repository.getProfile();
  }

  listProjects() {
    return this.repository.listProjects();
  }

  async getProject(slug: string) {
    const project = await this.repository.findProjectBySlug(slug);
    if (!project) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
    }
    return project;
  }

  listSkills() {
    return this.repository.listSkills();
  }

  async listExperience() {
    return chronological(await this.repository.listExperience());
  }

  async listEducation() {
    return chronological(await this.repository.listEducation());
  }

  async listCertifications() {
    return chronological(await this.repository.listCertifications());
  }
}
