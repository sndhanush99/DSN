import { describe, expect, it } from 'vitest';
import { portfolioData } from '../../src/modules/portfolio/portfolio.data.js';
import {
  portfolioSnapshotSchema, projectSchema, educationEntrySchema,
  technologySchema, slugSchema
} from '../../src/modules/portfolio/portfolio.schema.js';

describe('Portfolio schemas', () => {
  it('validates the complete reviewed data snapshot', () => {
    expect(portfolioSnapshotSchema.safeParse(portfolioData).success).toBe(true);
  });

  it('rejects duplicate project IDs', () => {
    expect(portfolioSnapshotSchema.safeParse({
      ...portfolioData,
      projects: [...portfolioData.projects, portfolioData.projects[0]!]
    }).success).toBe(false);
  });

  it('rejects malformed slugs', () => {
    expect(slugSchema.safeParse('INVALID slug').success).toBe(false);
    expect(slugSchema.safeParse('../private').success).toBe(false);
    expect(slugSchema.safeParse('a'.repeat(121)).success).toBe(false);
  });

  it('rejects unsafe and credential-bearing external URLs', () => {
    for (const githubUrl of ['javascript:alert(1)', 'https://user:password@example.com']) {
      expect(projectSchema.safeParse({
        ...portfolioData.projects[0]!, githubUrl
      }).success).toBe(false);
    }
  });

  it('rejects local media path traversal', () => {
    expect(projectSchema.safeParse({
      ...portfolioData.projects[0]!, previewUrl: '/assets/../private.txt'
    }).success).toBe(false);
  });

  it('rejects unknown skill stages', () => {
    expect(technologySchema.safeParse({
      id: 'angular', name: 'Angular', stage: 'expert'
    }).success).toBe(false);
  });

  it('rejects wrong timeline kinds and malformed dates', () => {
    expect(educationEntrySchema.safeParse({
      ...portfolioData.education[0]!, kind: 'professional'
    }).success).toBe(false);
    expect(educationEntrySchema.safeParse({
      ...portfolioData.education[0]!, start: '2022-13'
    }).success).toBe(false);
  });
});
