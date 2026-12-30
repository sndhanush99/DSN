-- Run as owner in Supabase SQL Editor after applying the approved snapshot.
-- Read-only assertions. No writes, no secrets, no destructive operations.
DO $check$
DECLARE
    active_id text;
    expected integer;
    actual integer;
BEGIN
    SELECT snapshot_id INTO STRICT active_id FROM public.dsn_ai_active_snapshot;
    SELECT chunk_count INTO STRICT expected FROM dsn_private.ai_snapshots
        WHERE snapshot_id = active_id;
    SELECT count(*) INTO actual FROM public.dsn_ai_chunks
        WHERE snapshot_id = active_id;
    IF expected <> actual OR actual = 0 THEN
        RAISE EXCEPTION 'Active chunk count mismatch';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.dsn_ai_chunks
        WHERE snapshot_id = active_id AND (
            extensions.vector_dims(embedding) <> 768 OR
            extensions.vector_norm(embedding) NOT BETWEEN 0.999 AND 1.001
        )
    ) THEN RAISE EXCEPTION 'Invalid vector'; END IF;
    IF (
        SELECT count(*) FROM pg_tables
        WHERE schemaname = 'public' AND rowsecurity
          AND tablename IN ('profiles','profile_identities','projects','project_media',
          'skills','skill_categories','timeline_entries',
          'dsn_ai_active_snapshot','dsn_ai_chunks')
    ) <> 9 THEN RAISE EXCEPTION 'RLS baseline not present'; END IF;
    IF EXISTS (
        SELECT 1 FROM pg_tables t CROSS JOIN (VALUES ('anon'), ('authenticated')) r(role_name)
        WHERE t.schemaname = 'public'
        AND t.tablename IN ('profiles','profile_identities','projects','project_media',
          'skills','skill_categories','timeline_entries',
          'dsn_ai_active_snapshot','dsn_ai_chunks')
        AND (
            NOT has_table_privilege(r.role_name, format('%I.%I',t.schemaname,t.tablename),'SELECT')
            OR has_table_privilege(r.role_name,format('%I.%I',t.schemaname,t.tablename),
                                   'INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
        )
    ) THEN RAISE EXCEPTION 'Public role grants invalid'; END IF;
    IF has_schema_privilege('anon','dsn_private','USAGE')
        OR has_schema_privilege('authenticated','dsn_private','USAGE')
    THEN RAISE EXCEPTION 'Private schema exposed'; END IF;
    IF EXISTS (
        SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='dsn_match_ai_chunks' AND p.prosecdef
    ) THEN RAISE EXCEPTION 'Unexpected SECURITY DEFINER'; END IF;
END
$check$;
SELECT 'PASS' AS ai_database_assertions,
       a.snapshot_id, count(c.chunk_id) AS active_chunks
FROM public.dsn_ai_active_snapshot a
JOIN public.dsn_ai_chunks c ON c.snapshot_id = a.snapshot_id
GROUP BY a.snapshot_id;
