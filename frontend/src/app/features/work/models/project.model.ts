export type ProjectCategory = 'development' | 'ai-ml' | 'photography' | 'video-editing';
export type PortfolioGroup = 'software' | 'photography' | 'video';

export interface ProjectImage {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

export interface PortfolioProject {
  readonly id: string;
  readonly title: string;
  readonly category: ProjectCategory;
  readonly description: string;
  readonly technologies: readonly string[];
  readonly featured: boolean;
  readonly status?: string;
  readonly thumbnail?: ProjectImage;
  readonly gallery?: readonly ProjectImage[];
  readonly overview?: string;
  readonly problem?: string;
  readonly features?: readonly string[];
  readonly architecture?: string;
  readonly learnings?: readonly string[];
  readonly githubUrl?: string;
  readonly liveDemoUrl?: string;
  readonly videoUrl?: string;
  readonly driveUrl?: string;
  readonly previewUrl?: string;
  readonly previewCaptionsUrl?: string;
  readonly previewHasAudio?: boolean;
}

export interface PortfolioGroupInfo {
  readonly id: PortfolioGroup;
  readonly title: string;
  readonly heading: string;
  readonly action: string;
}

export const PORTFOLIO_GROUPS: readonly PortfolioGroupInfo[] = [
  { id: 'software', title: 'Software Development', heading: 'Built with purpose.', action: 'View Project' },
  { id: 'photography', title: 'Photography', heading: 'Through my lens.', action: 'View Album' },
  { id: 'video', title: 'Video Editing', heading: 'Stories in motion.', action: 'Watch Project' },
];

export function projectGroup(category: ProjectCategory): PortfolioGroup {
  return category === 'photography' ? 'photography' :
    category === 'video-editing' ? 'video' : 'software';
}

/** Restrict external destination URLs and reject placeholder or unsafe schemes. */
export function externalUrl(value?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
