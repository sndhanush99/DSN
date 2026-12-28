export type TechnologyStage = 'used' | 'learning' | 'planned';

export interface Technology {
  readonly id: string;
  readonly name: string;
  readonly stage: TechnologyStage;
}

export interface TechnologyCategory {
  readonly id: string;
  readonly title: string;
  readonly technologies: readonly Technology[];
  readonly wide?: boolean;
}

export const STAGE_LABELS: Readonly<Record<TechnologyStage, string>> = {
  used: 'Used in projects or practice',
  learning: 'Learning',
  planned: 'Planned',
};

export const TECHNOLOGY_STAGES: readonly TechnologyStage[] = [
  'used', 'learning', 'planned',
];
