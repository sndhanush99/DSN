import { portfolioSnapshotSchema } from './portfolio.schema.js';
import type {
  Profile, PortfolioProject, TechnologyCategory,
  ProfessionalExperience, Education, Certification, PortfolioSnapshot
} from './portfolio.schema.js';
import { portfolioData } from './portfolio.data.js';

// Async contract permits a future database adapter without changing controllers.
export interface PortfolioRepository {
  getProfile(): Promise<Profile>;
  listProjects(): Promise<PortfolioProject[]>;
  findProjectBySlug(slug: string): Promise<PortfolioProject | undefined>;
  listSkills(): Promise<TechnologyCategory[]>;
  listExperience(): Promise<ProfessionalExperience[]>;
  listEducation(): Promise<Education[]>;
  listCertifications(): Promise<Certification[]>;
}

export class StaticPortfolioRepository implements PortfolioRepository {
  private readonly snapshot: PortfolioSnapshot;

  constructor(data: unknown = portfolioData) {
    this.snapshot = portfolioSnapshotSchema.parse(data);
  }

  async getProfile(): Promise<Profile> {
    return structuredClone(this.snapshot.profile);
  }

  async listProjects(): Promise<PortfolioProject[]> {
    return structuredClone(this.snapshot.projects);
  }

  async findProjectBySlug(slug: string): Promise<PortfolioProject | undefined> {
    const project = this.snapshot.projects.find((item) => item.id === slug);
    return project ? structuredClone(project) : undefined;
  }

  async listSkills(): Promise<TechnologyCategory[]> {
    return structuredClone(this.snapshot.skills);
  }

  async listExperience(): Promise<ProfessionalExperience[]> {
    return structuredClone(this.snapshot.experience);
  }

  async listEducation(): Promise<Education[]> {
    return structuredClone(this.snapshot.education);
  }

  async listCertifications(): Promise<Certification[]> {
    return structuredClone(this.snapshot.certifications);
  }
}
