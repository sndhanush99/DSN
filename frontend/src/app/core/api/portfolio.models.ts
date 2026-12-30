import type { TimelineEntry } from '../../features/experience/models/experience.model';
import type { TechnologyCategory } from '../../features/toolkit/models/technology.model';
import type { PortfolioProject } from '../../features/work/models/project.model';

export interface ProfileIdentity {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly interests: readonly string[];
}

export interface Profile {
  readonly name: string;
  readonly headline: string;
  readonly roles: readonly string[];
  readonly tagline: string;
  readonly about: {
    readonly headline: string;
    readonly introduction: string;
    readonly descriptions: readonly string[];
    readonly identities: readonly ProfileIdentity[];
  };
  readonly images: {
    readonly heroDesktop: string;
    readonly heroMobile: string;
    readonly aboutPortrait: string;
  };
}

export interface PortfolioEndpoints {
  profile: Profile;
  projects: readonly PortfolioProject[];
  skills: readonly TechnologyCategory[];
  experience: readonly TimelineEntry[];
  education: readonly TimelineEntry[];
  certifications: readonly TimelineEntry[];
}
