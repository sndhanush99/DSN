
-- ============================================================
-- DSN — Beyond the Code
-- Phase 5: Database Development
-- Migration 04: Portfolio Security
--
-- Purpose:
--   Enforce read-only access to public portfolio data.
--   Apply explicit role grants.
--   Define Row Level Security SELECT policies.
--   Protect internal database functions and sequences.
--
-- Dependencies:
--   Migration 01: Portfolio Validation Functions
--   Migration 02: Portfolio Schema
--   Migration 03: Portfolio Integrity
-- ============================================================


-- ============================================================
-- 1. Reinforce Row Level Security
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


-- ============================================================
-- 2. Remove existing table privileges
--
-- Establish a predictable permission baseline before
-- granting the minimum required access.
-- ============================================================

REVOKE ALL PRIVILEGES ON TABLE
    public.profiles,
    public.profile_identities,
    public.projects,
    public.project_media,
    public.skill_categories,
    public.skills,
    public.timeline_entries
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 3. Grant public schema usage
--
-- USAGE permits object lookup within the schema.
-- It does not grant table access or object creation.
-- ============================================================

GRANT USAGE ON SCHEMA public
TO anon, authenticated;


-- ============================================================
-- 4. Grant read-only table permissions
-- ============================================================

GRANT SELECT ON TABLE
    public.profiles,
    public.profile_identities,
    public.projects,
    public.project_media,
    public.skill_categories,
    public.skills,
    public.timeline_entries
TO anon, authenticated;


-- ============================================================
-- 5. Profile read policy
-- ============================================================

CREATE POLICY profiles_public_read
ON public.profiles
AS PERMISSIVE
FOR SELECT
TO anon, authenticated
USING (true);

COMMENT ON POLICY profiles_public_read
ON public.profiles IS
    'Allows public read-only access to portfolio profile data.';


-- ============================================================
-- 6. Profile identities read policy
-- ============================================================

CREATE POLICY profile_identities_public_read
ON public.profile_identities
AS PERMISSIVE
FOR SELECT
TO anon, authenticated
USING (true);

COMMENT ON POLICY profile_identities_public_read
ON public.profile_identities IS
    'Allows public read-only access to portfolio identities.';


-- ============================================================
-- 7. Projects read policy
-- ============================================================

CREATE POLICY projects_public_read
ON public.projects
AS PERMISSIVE
FOR SELECT
TO anon, authenticated
USING (true);

COMMENT ON POLICY projects_public_read
ON public.projects IS
    'Allows public read-only access to portfolio projects.';


-- ============================================================
-- 8. Project media read policy
-- ============================================================

CREATE POLICY project_media_public_read
ON public.project_media
AS PERMISSIVE
FOR SELECT
TO anon, authenticated
USING (true);

COMMENT ON POLICY project_media_public_read
ON public.project_media IS
    'Allows public read-only access to project media metadata.';


-- ============================================================
-- 9. Skill categories read policy
-- ============================================================

CREATE POLICY skill_categories_public_read
ON public.skill_categories
AS PERMISSIVE
FOR SELECT
TO anon, authenticated
USING (true);

COMMENT ON POLICY skill_categories_public_read
ON public.skill_categories IS
    'Allows public read-only access to skill categories.';


-- ============================================================
-- 10. Skills read policy
-- ============================================================

CREATE POLICY skills_public_read
ON public.skills
AS PERMISSIVE
FOR SELECT
TO anon, authenticated
USING (true);

COMMENT ON POLICY skills_public_read
ON public.skills IS
    'Allows public read-only access to portfolio skills.';


-- ============================================================
-- 11. Timeline entries read policy
-- ============================================================

CREATE POLICY timeline_entries_public_read
ON public.timeline_entries
AS PERMISSIVE
FOR SELECT
TO anon, authenticated
USING (true);

COMMENT ON POLICY timeline_entries_public_read
ON public.timeline_entries IS
    'Allows public read-only access to portfolio timeline entries.';


-- ============================================================
-- 12. Protect the project media identity sequence
-- ============================================================

REVOKE ALL PRIVILEGES ON SEQUENCE
    public.project_media_id_seq
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 13. Protect the private helper schema
-- ============================================================

REVOKE ALL PRIVILEGES ON SCHEMA dsn_private
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 14. Protect internal database functions
-- ============================================================

REVOKE EXECUTE ON ALL FUNCTIONS
IN SCHEMA dsn_private
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- End of Migration 04
-- ============================================================
