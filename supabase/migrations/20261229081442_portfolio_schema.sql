
-- ============================================================
-- DSN — Beyond the Code
-- Phase 5: Database Development
-- Migration 02: Portfolio Schema
--
-- Purpose:
--   Create the seven relational portfolio tables.
--   Preserve existing TypeScript and REST API contracts.
--
-- Dependencies:
--   Migration 01: Portfolio Validation Functions
--
-- Inventory:
--   7 tables
--   85 columns
--   7 primary keys
--   3 foreign keys
--   7 additional unique constraints
--
-- Integrity triggers and partial indexes: Migration 03
-- Final role grants and RLS policies: Migration 04
-- ============================================================


-- ============================================================
-- 1. Profiles
-- ============================================================

CREATE TABLE public.profiles (
    id text NOT NULL,

    name text NOT NULL,
    headline text NOT NULL,
    roles text[] NOT NULL,
    tagline text NOT NULL,

    about_headline text NOT NULL,
    about_introduction text NOT NULL,
    about_descriptions text[] NOT NULL,

    hero_desktop text NOT NULL,
    hero_mobile text NOT NULL,
    about_portrait text NOT NULL,

    sort_order integer NOT NULL DEFAULT 0,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT pk_profiles
        PRIMARY KEY (id),

    CONSTRAINT chk_profiles_singleton
        CHECK (id = 'dsn'),

    CONSTRAINT chk_profiles_name
        CHECK (dsn_private.is_nonempty_text(name)),

    CONSTRAINT chk_profiles_headline
        CHECK (dsn_private.is_nonempty_text(headline)),

    CONSTRAINT chk_profiles_roles
        CHECK (
            dsn_private.is_valid_text_array(roles)
            AND cardinality(roles) >= 1
        ),

    CONSTRAINT chk_profiles_tagline
        CHECK (dsn_private.is_nonempty_text(tagline)),

    CONSTRAINT chk_profiles_about_headline
        CHECK (
            dsn_private.is_nonempty_text(about_headline)
        ),

    CONSTRAINT chk_profiles_about_introduction
        CHECK (
            dsn_private.is_nonempty_text(about_introduction)
        ),

    CONSTRAINT chk_profiles_about_descriptions
        CHECK (
            dsn_private.is_valid_text_array(about_descriptions)
        ),

    CONSTRAINT chk_profiles_hero_desktop
        CHECK (
            dsn_private.is_local_asset_path(hero_desktop)
        ),

    CONSTRAINT chk_profiles_hero_mobile
        CHECK (
            dsn_private.is_local_asset_path(hero_mobile)
        ),

    CONSTRAINT chk_profiles_about_portrait
        CHECK (
            dsn_private.is_local_asset_path(about_portrait)
        ),

    CONSTRAINT chk_profiles_sort_order
        CHECK (sort_order >= 0)
);

COMMENT ON TABLE public.profiles IS
    'Singleton public portfolio profile and about content.';


-- ============================================================
-- 2. Profile identities
-- ============================================================

CREATE TABLE public.profile_identities (
    id text NOT NULL,
    profile_id text NOT NULL,

    title text NOT NULL,
    description text NOT NULL,
    interests text[] NOT NULL,

    sort_order integer NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT pk_profile_identities
        PRIMARY KEY (id),

    CONSTRAINT fk_profile_identities_profile
        FOREIGN KEY (profile_id)
        REFERENCES public.profiles (id)
        ON UPDATE RESTRICT
        ON DELETE CASCADE,

    CONSTRAINT uq_profile_identities_sort_order
        UNIQUE (profile_id, sort_order),

    CONSTRAINT chk_profile_identities_id
        CHECK (dsn_private.is_valid_slug(id)),

    CONSTRAINT chk_profile_identities_title
        CHECK (dsn_private.is_nonempty_text(title)),

    CONSTRAINT chk_profile_identities_description
        CHECK (
            dsn_private.is_nonempty_text(description)
        ),

    CONSTRAINT chk_profile_identities_interests
        CHECK (
            dsn_private.is_valid_text_array(interests)
        ),

    CONSTRAINT chk_profile_identities_sort_order
        CHECK (sort_order >= 0)
);

COMMENT ON TABLE public.profile_identities IS
    'Professional and creative identities belonging to the profile.';


-- ============================================================
-- 3. Projects
-- ============================================================

CREATE TABLE public.projects (
    id text NOT NULL,
    slug text NOT NULL,

    title text NOT NULL,
    category text NOT NULL,
    description text NOT NULL,
    technologies text[] NOT NULL,
    featured boolean NOT NULL,

    status text,
    overview text,
    problem text,
    features text[],
    architecture text,
    learnings text[],

    github_url text,
    live_demo_url text,
    video_url text,
    drive_url text,

    preview_url text,
    preview_captions_url text,
    preview_has_audio boolean,

    gallery_present boolean NOT NULL DEFAULT false,

    sort_order integer NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT pk_projects
        PRIMARY KEY (id),

    CONSTRAINT uq_projects_slug
        UNIQUE (slug),

    CONSTRAINT uq_projects_sort_order
        UNIQUE (sort_order),

    CONSTRAINT chk_projects_id
        CHECK (dsn_private.is_valid_slug(id)),

    CONSTRAINT chk_projects_slug
        CHECK (dsn_private.is_valid_slug(slug)),

    CONSTRAINT chk_projects_id_slug
        CHECK (id = slug),

    CONSTRAINT chk_projects_title
        CHECK (dsn_private.is_nonempty_text(title)),

    CONSTRAINT chk_projects_category
        CHECK (
            category IN (
                'development',
                'ai-ml',
                'photography',
                'video-editing'
            )
        ),

    CONSTRAINT chk_projects_description
        CHECK (
            dsn_private.is_nonempty_text(description)
        ),

    CONSTRAINT chk_projects_technologies
        CHECK (
            dsn_private.is_valid_text_array(technologies)
        ),

    CONSTRAINT chk_projects_status
        CHECK (
            status IS NULL
            OR dsn_private.is_nonempty_text(status)
        ),

    CONSTRAINT chk_projects_overview
        CHECK (
            overview IS NULL
            OR dsn_private.is_nonempty_text(overview)
        ),

    CONSTRAINT chk_projects_problem
        CHECK (
            problem IS NULL
            OR dsn_private.is_nonempty_text(problem)
        ),

    CONSTRAINT chk_projects_features
        CHECK (
            features IS NULL
            OR dsn_private.is_valid_text_array(features)
        ),

    CONSTRAINT chk_projects_architecture
        CHECK (
            architecture IS NULL
            OR dsn_private.is_nonempty_text(architecture)
        ),

    CONSTRAINT chk_projects_learnings
        CHECK (
            learnings IS NULL
            OR dsn_private.is_valid_text_array(learnings)
        ),

    CONSTRAINT chk_projects_github_url
        CHECK (
            github_url IS NULL
            OR dsn_private.is_https_url(github_url)
        ),

    CONSTRAINT chk_projects_live_demo_url
        CHECK (
            live_demo_url IS NULL
            OR dsn_private.is_https_url(live_demo_url)
        ),

    CONSTRAINT chk_projects_video_url
        CHECK (
            video_url IS NULL
            OR dsn_private.is_https_url(video_url)
        ),

    CONSTRAINT chk_projects_drive_url
        CHECK (
            drive_url IS NULL
            OR dsn_private.is_https_url(drive_url)
        ),

    CONSTRAINT chk_projects_preview_url
        CHECK (
            preview_url IS NULL
            OR dsn_private.is_media_url(preview_url)
        ),

    CONSTRAINT chk_projects_preview_captions_url
        CHECK (
            preview_captions_url IS NULL
            OR dsn_private.is_media_url(preview_captions_url)
        ),

    CONSTRAINT chk_projects_sort_order
        CHECK (sort_order >= 0)
);

COMMENT ON TABLE public.projects IS
    'Portfolio projects, case studies and public project links.';

COMMENT ON COLUMN public.projects.gallery_present IS
    'Distinguishes an omitted gallery from an explicitly present gallery.';

COMMENT ON COLUMN public.projects.slug IS
    'Public lookup identifier; currently equal to the project ID.';


-- ============================================================
-- 4. Project media
-- ============================================================

CREATE TABLE public.project_media (
    id bigint GENERATED ALWAYS AS IDENTITY,

    project_id text NOT NULL,
    media_type text NOT NULL,

    src text NOT NULL,
    alt text NOT NULL,

    width integer NOT NULL,
    height integer NOT NULL,

    sort_order integer NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT pk_project_media
        PRIMARY KEY (id),

    CONSTRAINT fk_project_media_project
        FOREIGN KEY (project_id)
        REFERENCES public.projects (id)
        ON UPDATE RESTRICT
        ON DELETE CASCADE,

    CONSTRAINT uq_project_media_sort_order
        UNIQUE (
            project_id,
            media_type,
            sort_order
        ),

    CONSTRAINT chk_project_media_type
        CHECK (
            media_type IN ('thumbnail', 'gallery')
        ),

    CONSTRAINT chk_project_media_src
        CHECK (dsn_private.is_media_url(src)),

    CONSTRAINT chk_project_media_alt
        CHECK (dsn_private.is_nonempty_text(alt)),

    CONSTRAINT chk_project_media_width
        CHECK (width > 0),

    CONSTRAINT chk_project_media_height
        CHECK (height > 0),

    CONSTRAINT chk_project_media_sort_order
        CHECK (sort_order >= 0)
);

COMMENT ON TABLE public.project_media IS
    'Project thumbnail and gallery image metadata.';

COMMENT ON COLUMN public.project_media.id IS
    'Internal generated identifier; not part of the public image API.';

COMMENT ON COLUMN public.project_media.src IS
    'Local frontend asset path or public HTTPS image URL.';


-- ============================================================
-- 5. Skill categories
-- ============================================================

CREATE TABLE public.skill_categories (
    id text NOT NULL,
    title text NOT NULL,

    wide boolean,

    sort_order integer NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT pk_skill_categories
        PRIMARY KEY (id),

    CONSTRAINT uq_skill_categories_sort_order
        UNIQUE (sort_order),

    CONSTRAINT chk_skill_categories_id
        CHECK (dsn_private.is_valid_slug(id)),

    CONSTRAINT chk_skill_categories_title
        CHECK (dsn_private.is_nonempty_text(title)),

    CONSTRAINT chk_skill_categories_sort_order
        CHECK (sort_order >= 0)
);

COMMENT ON TABLE public.skill_categories IS
    'Ordered technology categories displayed in the portfolio.';

COMMENT ON COLUMN public.skill_categories.wide IS
    'Optional presentation hint for the frontend bento grid.';


-- ============================================================
-- 6. Skills
-- ============================================================

CREATE TABLE public.skills (
    category_id text NOT NULL,
    id text NOT NULL,

    name text NOT NULL,
    stage text NOT NULL,

    sort_order integer NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT pk_skills
        PRIMARY KEY (category_id, id),

    CONSTRAINT fk_skills_category
        FOREIGN KEY (category_id)
        REFERENCES public.skill_categories (id)
        ON UPDATE RESTRICT
        ON DELETE CASCADE,

    CONSTRAINT uq_skills_sort_order
        UNIQUE (category_id, sort_order),

    CONSTRAINT chk_skills_id
        CHECK (dsn_private.is_valid_slug(id)),

    CONSTRAINT chk_skills_name
        CHECK (dsn_private.is_nonempty_text(name)),

    CONSTRAINT chk_skills_stage
        CHECK (
            stage IN ('used', 'learning', 'planned')
        ),

    CONSTRAINT chk_skills_sort_order
        CHECK (sort_order >= 0)
);

COMMENT ON TABLE public.skills IS
    'Individual technologies and their current learning stages.';


-- ============================================================
-- 7. Timeline entries
-- ============================================================

CREATE TABLE public.timeline_entries (
    id text NOT NULL,
    kind text NOT NULL,

    title text NOT NULL,
    organization text NOT NULL,

    start_date text,
    end_date text,
    current boolean,

    location text,
    employment_type text,
    description text,

    highlights text[],
    technologies text[],

    credential_url text,

    sort_order integer NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT pk_timeline_entries
        PRIMARY KEY (id),

    CONSTRAINT uq_timeline_entries_sort_order
        UNIQUE (kind, sort_order),

    CONSTRAINT chk_timeline_entries_id
        CHECK (dsn_private.is_valid_slug(id)),

    CONSTRAINT chk_timeline_entries_kind
        CHECK (
            kind IN (
                'professional',
                'education',
                'certification'
            )
        ),

    CONSTRAINT chk_timeline_entries_title
        CHECK (dsn_private.is_nonempty_text(title)),

    CONSTRAINT chk_timeline_entries_organization
        CHECK (
            dsn_private.is_nonempty_text(organization)
        ),

    CONSTRAINT chk_timeline_entries_start_date
        CHECK (
            start_date IS NULL
            OR dsn_private.is_partial_date(start_date)
        ),

    CONSTRAINT chk_timeline_entries_end_date
        CHECK (
            end_date IS NULL
            OR dsn_private.is_partial_date(end_date)
        ),

    CONSTRAINT chk_timeline_entries_date_range
        CHECK (
            dsn_private.is_valid_date_range(
                start_date,
                end_date
            )
        ),

    CONSTRAINT chk_timeline_entries_current
        CHECK (
            current IS NOT TRUE
            OR end_date IS NULL
        ),

    CONSTRAINT chk_timeline_entries_location
        CHECK (
            location IS NULL
            OR dsn_private.is_nonempty_text(location)
        ),

    CONSTRAINT chk_timeline_entries_employment_type
        CHECK (
            employment_type IS NULL
            OR dsn_private.is_nonempty_text(employment_type)
        ),

    CONSTRAINT chk_timeline_entries_description
        CHECK (
            description IS NULL
            OR dsn_private.is_nonempty_text(description)
        ),

    CONSTRAINT chk_timeline_entries_highlights
        CHECK (
            highlights IS NULL
            OR dsn_private.is_valid_text_array(highlights)
        ),

    CONSTRAINT chk_timeline_entries_technologies
        CHECK (
            technologies IS NULL
            OR dsn_private.is_valid_text_array(technologies)
        ),

    CONSTRAINT chk_timeline_entries_credential_url
        CHECK (
            credential_url IS NULL
            OR dsn_private.is_https_url(credential_url)
        ),

    CONSTRAINT chk_timeline_entries_sort_order
        CHECK (sort_order >= 0)
);

COMMENT ON TABLE public.timeline_entries IS
    'Professional experience, education and certification records.';

COMMENT ON COLUMN public.timeline_entries.start_date IS
    'Original partial start date in YYYY or YYYY-MM format.';

COMMENT ON COLUMN public.timeline_entries.end_date IS
    'Original partial end date in YYYY or YYYY-MM format.';


-- ============================================================
-- 8. Defensive security baseline
--
-- Enable RLS immediately when the tables are created.
-- No public access policies are introduced in this migration.
--
-- Migration 04 will grant the approved read-only access.
-- ============================================================

ALTER TABLE public.profiles
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profile_identities
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.projects
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.project_media
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.skill_categories
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.skills
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.timeline_entries
    ENABLE ROW LEVEL SECURITY;


-- Remove potentially inherited default API table grants.

REVOKE ALL PRIVILEGES ON TABLE
    public.profiles,
    public.profile_identities,
    public.projects,
    public.project_media,
    public.skill_categories,
    public.skills,
    public.timeline_entries
FROM PUBLIC, anon, authenticated;


-- Restrict the generated media identity sequence.

REVOKE ALL PRIVILEGES
ON SEQUENCE public.project_media_id_seq
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- End of Migration 02
-- ============================================================
