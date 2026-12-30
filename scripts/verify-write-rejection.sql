-- Run only after owner authorizes the zero-row privilege probes.
-- No rows are changed; transaction is rolled back, including if a probe fails.
BEGIN;
SET LOCAL ROLE anon;
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['profiles','profile_identities','projects','project_media',
        'skill_categories','skills','timeline_entries','dsn_ai_active_snapshot','dsn_ai_chunks']
    LOOP
        BEGIN
            EXECUTE format('DELETE FROM public.%I WHERE false', t);
            RAISE EXCEPTION 'Unexpected anonymous DELETE permission on %', t;
        EXCEPTION WHEN insufficient_privilege THEN NULL;
        END;
    END LOOP;
END;
$$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['profiles','profile_identities','projects','project_media',
        'skill_categories','skills','timeline_entries','dsn_ai_active_snapshot','dsn_ai_chunks']
    LOOP
        BEGIN
            EXECUTE format('DELETE FROM public.%I WHERE false', t);
            RAISE EXCEPTION 'Unexpected authenticated DELETE permission on %', t;
        EXCEPTION WHEN insufficient_privilege THEN NULL;
        END;
    END LOOP;
END;
$$;
RESET ROLE;
ROLLBACK;
