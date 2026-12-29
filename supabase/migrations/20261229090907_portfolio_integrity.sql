
-- ============================================================
-- DSN — Beyond the Code
-- Phase 5: Database Development
-- Migration 03: Portfolio Integrity
--
-- Purpose:
--   Enforce single-thumbnail uniqueness.
--   Maintain automatic update timestamps.
--   Protect cross-table gallery consistency.
--
-- Dependencies:
--   Migration 01: Portfolio Validation Functions
--   Migration 02: Portfolio Schema
--
-- Inventory:
--   1 partial unique index
--   3 trigger functions
--   9 triggers
-- ============================================================


-- ============================================================
-- 1. Single thumbnail per project
-- ============================================================

CREATE UNIQUE INDEX uq_project_media_thumbnail
ON public.project_media (project_id)
WHERE media_type = 'thumbnail';

COMMENT ON INDEX public.uq_project_media_thumbnail IS
    'Allows at most one thumbnail per project.';


-- ============================================================
-- 2. Automatic timestamp update function
-- ============================================================

CREATE FUNCTION dsn_private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := pg_catalog.now();

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION dsn_private.set_updated_at() IS
    'Automatically maintains the updated_at timestamp.';


-- ============================================================
-- 3. Timestamp triggers
-- ============================================================

CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION dsn_private.set_updated_at();


CREATE TRIGGER trg_profile_identities_updated_at
BEFORE UPDATE ON public.profile_identities
FOR EACH ROW
EXECUTE FUNCTION dsn_private.set_updated_at();


CREATE TRIGGER trg_projects_updated_at
BEFORE UPDATE ON public.projects
FOR EACH ROW
EXECUTE FUNCTION dsn_private.set_updated_at();


CREATE TRIGGER trg_project_media_updated_at
BEFORE UPDATE ON public.project_media
FOR EACH ROW
EXECUTE FUNCTION dsn_private.set_updated_at();


CREATE TRIGGER trg_skill_categories_updated_at
BEFORE UPDATE ON public.skill_categories
FOR EACH ROW
EXECUTE FUNCTION dsn_private.set_updated_at();


CREATE TRIGGER trg_skills_updated_at
BEFORE UPDATE ON public.skills
FOR EACH ROW
EXECUTE FUNCTION dsn_private.set_updated_at();


CREATE TRIGGER trg_timeline_entries_updated_at
BEFORE UPDATE ON public.timeline_entries
FOR EACH ROW
EXECUTE FUNCTION dsn_private.set_updated_at();


-- ============================================================
-- 4. Gallery media integrity function
--
-- A gallery image may only belong to a project whose
-- gallery_present flag is true.
--
-- Updating the parent row serializes conflicting changes
-- and creates a new row version for concurrency protection.
--
-- The project timestamp is also refreshed by its existing
-- updated_at trigger.
-- ============================================================

CREATE FUNCTION dsn_private.enforce_gallery_media()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    -- Thumbnail records do not require a gallery.
    IF NEW.media_type <> 'gallery' THEN
        RETURN NEW;
    END IF;

    -- Serialize gallery additions against parent changes.
    UPDATE public.projects
    SET gallery_present = true
    WHERE id = NEW.project_id
      AND gallery_present IS TRUE;

    IF NOT FOUND THEN

        -- Distinguish a missing parent from a disabled gallery.
        IF NOT EXISTS (
            SELECT 1
            FROM public.projects
            WHERE id = NEW.project_id
        ) THEN
            RAISE EXCEPTION
                USING
                    ERRCODE = '23503',
                    MESSAGE = 'Referenced project does not exist.',
                    CONSTRAINT = 'fk_project_media_project';
        END IF;

        RAISE EXCEPTION
            USING
                ERRCODE = '23514',
                MESSAGE = 'Gallery media requires gallery_present to be true.',
                CONSTRAINT = 'chk_project_media_gallery_present';

    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION dsn_private.enforce_gallery_media() IS
    'Prevents gallery media from referencing a project with a disabled gallery.';


-- ============================================================
-- 5. Gallery media integrity trigger
--
-- Runs when media is inserted or when its parent project
-- or media type is changed.
-- ============================================================

CREATE TRIGGER trg_project_media_gallery_integrity
BEFORE INSERT OR UPDATE OF project_id, media_type
ON public.project_media
FOR EACH ROW
EXECUTE FUNCTION dsn_private.enforce_gallery_media();


-- ============================================================
-- 6. Project gallery integrity function
--
-- A project cannot disable its gallery while associated
-- gallery image records still exist.
--
-- The existing parent row update coordinates with the
-- gallery media trigger.
-- ============================================================

CREATE FUNCTION dsn_private.enforce_project_gallery()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    IF NEW.gallery_present IS FALSE
       AND OLD.gallery_present IS DISTINCT FROM NEW.gallery_present
    THEN

        IF EXISTS (
            SELECT 1
            FROM public.project_media
            WHERE project_id = OLD.id
              AND media_type = 'gallery'
        ) THEN

            RAISE EXCEPTION
                USING
                    ERRCODE = '23514',
                    MESSAGE = 'Cannot disable a gallery while gallery media exists.',
                    CONSTRAINT = 'chk_projects_gallery_consistency';

        END IF;

    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION dsn_private.enforce_project_gallery() IS
    'Prevents disabling a project gallery while gallery media remains.';


-- ============================================================
-- 7. Project gallery integrity trigger
-- ============================================================

CREATE TRIGGER trg_projects_gallery_integrity
BEFORE UPDATE OF gallery_present
ON public.projects
FOR EACH ROW
EXECUTE FUNCTION dsn_private.enforce_project_gallery();


-- ============================================================
-- 8. Restrict direct execution of internal functions
-- ============================================================

REVOKE EXECUTE ON FUNCTION
    dsn_private.set_updated_at(),
    dsn_private.enforce_gallery_media(),
    dsn_private.enforce_project_gallery()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- End of Migration 03
-- ============================================================
