import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../../utils/app-error.js';
import type { PortfolioRepository } from './portfolio.repository.js';
import {
  experienceSchema, educationSchema, certificationsSchema,
  projectsSchema, skillsSchema
} from './portfolio.schema.js';
import {
  mapProfile, mapProject, mapSkillCategory, mapTimelineEntry,
  readRows, validated
} from './portfolio.mapper.js';

// Select only API-relevant columns. Embedded reads use the three existing
// foreign keys and avoid a separate request for every parent row.
const PROFILE = 'name,headline,roles,tagline,about_headline,about_introduction,about_descriptions,hero_desktop,hero_mobile,about_portrait,profile_identities(id,title,description,interests,sort_order)';
const PROJECT = 'id,title,category,description,technologies,featured,status,overview,problem,features,architecture,learnings,github_url,live_demo_url,video_url,drive_url,preview_url,preview_captions_url,preview_has_audio,gallery_present,project_media(media_type,src,alt,width,height,sort_order)';
const SKILLS = 'id,title,wide,skills(id,name,stage,sort_order)';
const TIMELINE = 'id,kind,title,organization,start_date,end_date,current,location,employment_type,description,highlights,technologies,credential_url';
const TIMEOUT_MS = 10_000;

type QueryResult = { data: unknown; error: unknown };
type Query = () => PromiseLike<QueryResult>;

export class SupabasePortfolioRepository implements PortfolioRepository {
  private readonly client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  private async read(query: Query): Promise<unknown> {
    try {
      const { data, error } = await query();
      if (error) throw error;
      return data;
    } catch {
      // Do not disclose raw provider errors, URLs, SQL, or credentials.
      throw new AppError(503, 'PORTFOLIO_DATA_UNAVAILABLE', 'Portfolio data is temporarily unavailable');
    }
  }

  async getProfile() {
    const data = await this.read(() => this.client.from('profiles')
      .select(PROFILE).eq('id', 'dsn')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)).maybeSingle());
    if (data === null) {
      throw new AppError(503, 'PORTFOLIO_DATA_UNAVAILABLE', 'Portfolio data is temporarily unavailable');
    }
    return validated(() => mapProfile(data));
  }

  async listProjects() {
    const data = await this.read(() => this.client.from('projects')
      .select(PROJECT).order('sort_order').order('id')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)));
    return validated(() => projectsSchema.parse(readRows(data).map(mapProject)));
  }

  async findProjectBySlug(slug: string) {
    const data = await this.read(() => this.client.from('projects')
      .select(PROJECT).eq('slug', slug)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)).maybeSingle());
    if (data === null) return undefined;
    return validated(() => mapProject(data));
  }

  async listSkills() {
    const data = await this.read(() => this.client.from('skill_categories')
      .select(SKILLS).order('sort_order').order('id')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)));
    return validated(() => skillsSchema.parse(readRows(data).map(mapSkillCategory)));
  }

  private async timeline(kind: 'professional' | 'education' | 'certification') {
    const data = await this.read(() => this.client.from('timeline_entries')
      .select(TIMELINE).eq('kind', kind).order('sort_order').order('id')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)));
    return validated(() => readRows(data).map(mapTimelineEntry));
  }

  async listExperience() {
    const rows = await this.timeline('professional');
    return validated(() => experienceSchema.parse(rows));
  }

  async listEducation() {
    const rows = await this.timeline('education');
    return validated(() => educationSchema.parse(rows));
  }

  async listCertifications() {
    const rows = await this.timeline('certification');
    return validated(() => certificationsSchema.parse(rows));
  }
}
