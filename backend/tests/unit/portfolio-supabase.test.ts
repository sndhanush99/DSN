import { describe, expect, it } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { parseEnv } from '../../src/config/env.js';
import { createPortfolioRepository } from '../../src/config/supabase.js';
import { StaticPortfolioRepository } from '../../src/modules/portfolio/portfolio.repository.js';
import { SupabasePortfolioRepository } from '../../src/modules/portfolio/portfolio.supabase.repository.js';
import { mapProject, mapSkillCategory, mapTimelineEntry } from '../../src/modules/portfolio/portfolio.mapper.js';

const project = {
  id: 'test-project',
  title: 'Test Project',
  category: 'development',
  description: 'Test',
  technologies: [],
  featured: false,
  gallery_present: false,
  preview_has_audio: false,
  github_url: null,
  features: [],
  project_media: []
};

const media = {
  media_type: 'gallery',
  src: '/assets/test.webp',
  alt: 'Test image',
  width: 100,
  height: 100,
  sort_order: 0
};

function mockRepository(body: unknown, status = 200) {
  const client = createClient('https://example.supabase.co', 'sb_publishable_test', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: async () => new Response(JSON.stringify(body), {
        status, headers: { 'Content-Type': 'application/json' }
      })
    }
  });
  return new SupabasePortfolioRepository(client);
}

describe('Supabase portfolio integration', () => {
  it('keeps default static mode for deterministic testing', () => {
    expect(createPortfolioRepository(parseEnv({ NODE_ENV: 'test' })))
      .toBeInstanceOf(StaticPortfolioRepository);
  });

  it('requires an explicit database in production startup', () => {
    expect(() => createPortfolioRepository(parseEnv({ NODE_ENV: 'production' }))).toThrow();
  });

  it('rejects missing Supabase configuration', () => {
    expect(() => parseEnv({ PORTFOLIO_DATA_SOURCE: 'supabase' })).toThrow('SUPABASE_URL');
  });

  it('rejects a privileged key', () => {
    expect(() => parseEnv({
      PORTFOLIO_DATA_SOURCE: 'supabase',
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_secret_example'
    })).toThrow('SUPABASE_PUBLISHABLE_KEY');
  });

  it('creates the SQL repository with a publishable key', () => {
    expect(createPortfolioRepository(parseEnv({
      PORTFOLIO_DATA_SOURCE: 'supabase',
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test'
    }))).toBeInstanceOf(SupabasePortfolioRepository);
  });

  it('preserves false, empty arrays and omitted optional properties', () => {
    const mapped = mapProject(project);
    expect(mapped.previewHasAudio).toBe(false);
    expect(mapped.features).toEqual([]);
    expect(mapped).not.toHaveProperty('githubUrl');
    expect(mapped).not.toHaveProperty('gallery');
  });

  it('preserves an explicitly empty gallery', () => {
    expect(mapProject({ ...project, gallery_present: true }).gallery).toEqual([]);
  });

  it('orders media and strips internal metadata', () => {
    const mapped = mapProject({
      ...project, gallery_present: true,
      project_media: [
        { ...media, alt: 'Second', sort_order: 1 },
        media
      ]
    });
    expect(mapped.gallery?.map(image => image.alt)).toEqual(['Test image', 'Second']);
    expect(mapped.gallery?.[0]).not.toHaveProperty('sort_order');
  });

  it('rejects inconsistent gallery data', () => {
    expect(() => mapProject({ ...project, project_media: [media] })).toThrow();
  });

  it('orders category skills and preserves false wide values', () => {
    const mapped = mapSkillCategory({
      id: 'frontend', title: 'Frontend', wide: false, skills: [
        { id: 'typescript', name: 'TypeScript', stage: 'used', sort_order: 1 },
        { id: 'angular', name: 'Angular', stage: 'used', sort_order: 0 }
      ]
    });
    expect(mapped.wide).toBe(false);
    expect(mapped.technologies.map(skill => skill.id)).toEqual(['angular', 'typescript']);
  });

  it('preserves timeline precision and optional values', () => {
    expect(mapTimelineEntry({
      id: 'test-education', kind: 'education', title: 'Test',
      organization: 'Example', start_date: '2022', end_date: null,
      current: false
    })).toEqual({
      id: 'test-education', kind: 'education', title: 'Test',
      organization: 'Example', start: '2022', current: false
    });
  });

  it('maps a successful database response', async () => {
    const repo = mockRepository([project]);
    expect(await repo.listProjects()).toEqual([mapProject(project)]);
  });

  it('does not silently substitute static data when the query fails', async () => {
    const repo = mockRepository({
      message: 'provider-internal detail', code: '42501', details: null, hint: null
    }, 403);
    await expect(repo.listProjects()).rejects.toThrow('Portfolio data is temporarily unavailable');
  });

  it('rejects malformed records with a sanitized error', async () => {
    const repo = mockRepository([{ ...project, category: 'invalid' }]);
    await expect(repo.listProjects()).rejects.toThrow('Portfolio data is invalid');
  });
});
describe('Supabase repository additional coverage', () => {
  const baseline = new StaticPortfolioRepository();

  it('retrieves and maps the complete profile', async () => {
    const expected = await baseline.getProfile();

    const row = {
      name: expected.name,
      headline: expected.headline,
      roles: expected.roles,
      tagline: expected.tagline,
      about_headline: expected.about.headline,
      about_introduction: expected.about.introduction,
      about_descriptions: expected.about.descriptions,
      hero_desktop: expected.images.heroDesktop,
      hero_mobile: expected.images.heroMobile,
      about_portrait: expected.images.aboutPortrait,
      profile_identities: expected.about.identities
        .map((identity, sort_order) => ({
          ...identity,
          sort_order
        }))
        .reverse()
    };

    const repo = mockRepository([row]);

    expect(await repo.getProfile()).toEqual(expected);
  });

  it('rejects a missing profile', async () => {
    const repo = mockRepository([]);

    await expect(repo.getProfile()).rejects.toThrow(
      'Portfolio data is temporarily unavailable'
    );
  });

  it('retrieves a project by slug', async () => {
    const repo = mockRepository([project]);

    expect(
      await repo.findProjectBySlug('test-project')
    ).toEqual(mapProject(project));
  });

  it('returns undefined for a missing project', async () => {
    const repo = mockRepository([]);

    expect(
      await repo.findProjectBySlug('missing-project')
    ).toBeUndefined();
  });

  it('retrieves skill categories and ordered skills', async () => {
    const repo = mockRepository([
      {
        id: 'frontend',
        title: 'Frontend',
        wide: false,
        skills: [
          {
            id: 'typescript',
            name: 'TypeScript',
            stage: 'used',
            sort_order: 1
          },
          {
            id: 'angular',
            name: 'Angular',
            stage: 'used',
            sort_order: 0
          }
        ]
      }
    ]);

    expect(await repo.listSkills()).toEqual([
      {
        id: 'frontend',
        title: 'Frontend',
        wide: false,
        technologies: [
          {
            id: 'angular',
            name: 'Angular',
            stage: 'used'
          },
          {
            id: 'typescript',
            name: 'TypeScript',
            stage: 'used'
          }
        ]
      }
    ]);
  });

  const databaseFields: Record<string, string> = {
    start: 'start_date',
    end: 'end_date',
    employmentType: 'employment_type',
    credentialUrl: 'credential_url'
  };

  const timelineMethods = [
    'listExperience',
    'listEducation',
    'listCertifications'
  ] as const;

  for (const method of timelineMethods) {
    it(`retrieves and maps ${method}`, async () => {
      const expected = await baseline[method]();

      const rows = expected.map(entry =>
        Object.fromEntries(
          Object.entries(entry).map(([key, value]) => [
            databaseFields[key] ?? key,
            value
          ])
        )
      );

      const repo = mockRepository(rows);

      expect(await repo[method]()).toEqual(expected);
    });
  }

  it('rejects malformed Supabase URLs', () => {
    expect(() =>
      parseEnv({
        PORTFOLIO_DATA_SOURCE: 'supabase',
        SUPABASE_URL: 'invalid-url',
        SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test'
      })
    ).toThrow('SUPABASE_URL');
  });

  it('rejects invalid repository configuration', () => {
    const config = parseEnv({
      PORTFOLIO_DATA_SOURCE: 'supabase',
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test'
    });

    expect(() =>
      createPortfolioRepository({
        ...config,
        SUPABASE_PUBLISHABLE_KEY: ''
      })
    ).toThrow('Invalid Supabase configuration');
  });

  it('maps project thumbnails', () => {
    const mapped = mapProject({
      ...project,
      project_media: [
        {
          ...media,
          media_type: 'thumbnail'
        }
      ]
    });

    expect(mapped.thumbnail).toEqual({
      src: media.src,
      alt: media.alt,
      width: media.width,
      height: media.height
    });
  });

  it('rejects duplicate project thumbnails', () => {
    expect(() =>
      mapProject({
        ...project,
        project_media: [
          {
            ...media,
            media_type: 'thumbnail'
          },
          {
            ...media,
            media_type: 'thumbnail',
            sort_order: 1
          }
        ]
      })
    ).toThrow('Portfolio data is invalid');
  });
});