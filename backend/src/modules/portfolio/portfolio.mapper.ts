import { z } from 'zod';
import { AppError } from '../../utils/app-error.js';
import {
  profileSchema, projectSchema, projectImageSchema,
  technologyCategorySchema, timelineEntrySchema
} from './portfolio.schema.js';

const rowSchema = z.record(z.string(), z.unknown());
type Row = z.infer<typeof rowSchema>;
const rowsSchema = z.array(rowSchema);
const orderSchema = z.number().int().nonnegative();

export function invalidPortfolioData(): AppError {
  return new AppError(500, 'PORTFOLIO_DATA_INVALID', 'Portfolio data is invalid');
}

// Convert any schema/mapper failures into a safe application error.
export function validated<T>(read: () => T): T {
  try {
    return read();
  } catch {
    throw invalidPortfolioData();
  }
}

export function readRows(value: unknown): Row[] {
  return rowsSchema.parse(value);
}

function orderedRows(value: unknown): Row[] {
  return readRows(value).map(row => ({
    row, order: orderSchema.parse(row.sort_order)
  })).sort((a, b) => a.order - b.order).map(item => item.row);
}

// Null is SQL's representation of an absent optional API property.
// Keep false, empty arrays, and any other present values for schema validation.
function optionalFields(row: Row, names: Record<string, string>): Row {
  return Object.fromEntries(
    Object.entries(names)
      .filter(([, column]) => row[column] !== null && row[column] !== undefined)
      .map(([property, column]) => [property, row[column]])
  );
}

export function mapProfile(value: unknown) {
  const row = rowSchema.parse(value);
  return profileSchema.parse({
    name: row.name,
    headline: row.headline,
    roles: row.roles,
    tagline: row.tagline,
    about: {
      headline: row.about_headline,
      introduction: row.about_introduction,
      descriptions: row.about_descriptions,
      identities: orderedRows(row.profile_identities).map(identity => ({
        id: identity.id,
        title: identity.title,
        description: identity.description,
        interests: identity.interests
      }))
    },
    images: {
      heroDesktop: row.hero_desktop,
      heroMobile: row.hero_mobile,
      aboutPortrait: row.about_portrait
    }
  });
}

export function mapProject(value: unknown) {
  const row = rowSchema.parse(value);
  const galleryPresent = z.boolean().parse(row.gallery_present);
  const media = orderedRows(row.project_media).map(item => ({
    type: z.enum(['thumbnail', 'gallery']).parse(item.media_type),
    image: projectImageSchema.parse({
      src: item.src, alt: item.alt, width: item.width, height: item.height
    })
  }));
  const thumbnails = media.filter(item => item.type === 'thumbnail');
  const gallery = media.filter(item => item.type === 'gallery').map(item => item.image);
  if (thumbnails.length > 1 || (!galleryPresent && gallery.length > 0)) {
    throw invalidPortfolioData();
  }

  return projectSchema.parse({
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    technologies: row.technologies,
    featured: row.featured,
    ...(thumbnails[0] ? { thumbnail: thumbnails[0].image } : {}),
    ...(galleryPresent ? { gallery } : {}),
    ...optionalFields(row, {
      status: 'status', overview: 'overview', problem: 'problem',
      features: 'features', architecture: 'architecture', learnings: 'learnings',
      githubUrl: 'github_url', liveDemoUrl: 'live_demo_url', videoUrl: 'video_url',
      driveUrl: 'drive_url', previewUrl: 'preview_url',
      previewCaptionsUrl: 'preview_captions_url', previewHasAudio: 'preview_has_audio'
    })
  });
}

export function mapSkillCategory(value: unknown) {
  const row = rowSchema.parse(value);
  return technologyCategorySchema.parse({
    id: row.id,
    title: row.title,
    technologies: orderedRows(row.skills).map(skill => ({
      id: skill.id, name: skill.name, stage: skill.stage
    })),
    ...optionalFields(row, { wide: 'wide' })
  });
}

export function mapTimelineEntry(value: unknown) {
  const row = rowSchema.parse(value);
  return timelineEntrySchema.parse({
    id: row.id, kind: row.kind, title: row.title, organization: row.organization,
    ...optionalFields(row, {
      start: 'start_date', end: 'end_date', current: 'current',
      location: 'location', employmentType: 'employment_type',
      description: 'description', highlights: 'highlights',
      technologies: 'technologies', credentialUrl: 'credential_url'
    })
  });
}
