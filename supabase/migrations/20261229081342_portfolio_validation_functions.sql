
-- ============================================================
-- DSN — Beyond the Code
-- Phase 5: Database Development
-- Migration 01: Portfolio Validation Functions
--
-- Purpose:
--   Provide reusable validation functions for portfolio tables.
--
-- Dependencies:
--   PostgreSQL 17
--
-- Security:
--   Internal functions are isolated in the dsn_private schema.
--   No SECURITY DEFINER functions are required.
-- ============================================================


-- ============================================================
-- 1. Internal validation schema
-- ============================================================

CREATE SCHEMA dsn_private;

REVOKE ALL ON SCHEMA dsn_private
FROM PUBLIC, anon, authenticated;

COMMENT ON SCHEMA dsn_private IS
    'Internal database utilities for DSN portfolio validation.';


-- ============================================================
-- 2. Nonempty text validation
-- ============================================================

CREATE FUNCTION dsn_private.is_nonempty_text(
    p_value text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
    SELECT pg_catalog.char_length(p_value) > 0;
$$;


-- ============================================================
-- 3. Slug and identifier validation
-- ============================================================

CREATE FUNCTION dsn_private.is_valid_slug(
    p_value text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
    SELECT
        pg_catalog.char_length(p_value) BETWEEN 1 AND 120
        AND p_value COLLATE pg_catalog."C"
            ~ '^[a-z0-9]+(-[a-z0-9]+)*$';
$$;


-- ============================================================
-- 4. Text array validation
-- ============================================================

CREATE FUNCTION dsn_private.is_valid_text_array(
    p_values text[]
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
    SELECT
        (
            pg_catalog.cardinality(p_values) = 0
            OR (
                pg_catalog.array_ndims(p_values) = 1
                AND pg_catalog.array_lower(p_values, 1) = 1
            )
        )
        AND NOT EXISTS (
            SELECT 1
            FROM pg_catalog.unnest(p_values) AS item(value)
            WHERE item.value IS NULL
               OR pg_catalog.char_length(item.value) = 0
        );
$$;


-- ============================================================
-- 5. Local asset path validation
-- ============================================================

CREATE FUNCTION dsn_private.is_local_asset_path(
    p_value text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
    SELECT
        p_value COLLATE pg_catalog."C"
        ~ '^/assets/([A-Za-z0-9][A-Za-z0-9._-]*/)*[A-Za-z0-9][A-Za-z0-9._-]*$';
$$;


-- ============================================================
-- 6. HTTPS URL structural validation
--
-- This is intentionally not a complete URL parser.
-- Full URL validation remains in the backend Zod schemas.
-- ============================================================

CREATE FUNCTION dsn_private.is_https_url(
    p_value text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
    SELECT
        p_value COLLATE pg_catalog."C"
            ~ '^https://[^/?#@[:space:][:cntrl:]]+([/?#].*)?$'
        AND p_value COLLATE pg_catalog."C"
            !~ '[[:space:][:cntrl:]]'
        AND pg_catalog.strpos(
            p_value,
            pg_catalog.chr(92)
        ) = 0;
$$;


-- ============================================================
-- 7. Media URL validation
-- ============================================================

CREATE FUNCTION dsn_private.is_media_url(
    p_value text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
    SELECT
        dsn_private.is_local_asset_path(p_value)
        OR dsn_private.is_https_url(p_value);
$$;


-- ============================================================
-- 8. Partial date validation
--
-- Supported formats:
--   YYYY
--   YYYY-MM
-- ============================================================

CREATE FUNCTION dsn_private.is_partial_date(
    p_value text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
    SELECT
        p_value COLLATE pg_catalog."C"
        ~ '^[0-9]{4}(-(0[1-9]|1[0-2]))?$';
$$;


-- ============================================================
-- 9. Chronological date range validation
--
-- Year-only start dates use January as the earliest
-- possible month for comparison.
--
-- Year-only end dates use December as the latest
-- possible month for comparison.
--
-- Original stored date values remain unchanged.
-- ============================================================

CREATE FUNCTION dsn_private.is_valid_date_range(
    p_start text,
    p_end text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
CALLED ON NULL INPUT
SET search_path = ''
AS $$
    SELECT CASE
        WHEN p_start IS NOT NULL
             AND NOT dsn_private.is_partial_date(p_start)
            THEN false

        WHEN p_end IS NOT NULL
             AND NOT dsn_private.is_partial_date(p_end)
            THEN false

        WHEN p_start IS NULL OR p_end IS NULL
            THEN true

        ELSE
            (
                CASE
                    WHEN pg_catalog.char_length(p_start) = 4
                        THEN p_start || '-01'
                    ELSE p_start
                END
            ) COLLATE pg_catalog."C"
            <=
            (
                CASE
                    WHEN pg_catalog.char_length(p_end) = 4
                        THEN p_end || '-12'
                    ELSE p_end
                END
            ) COLLATE pg_catalog."C"
    END;
$$;


-- ============================================================
-- 10. Restrict direct execution by public API roles
-- ============================================================

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA dsn_private
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- End of Migration 01
-- ============================================================
