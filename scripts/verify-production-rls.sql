-- Run as owner in Supabase SQL Editor. READ ONLY: inspect grants and RLS.
-- Does not publish content, change data, regenerate embeddings or apply migrations.
BEGIN READ ONLY;
WITH targets(name) AS (
    VALUES ('profiles'), ('profile_identities'), ('projects'), ('project_media'),
           ('skill_categories'), ('skills'), ('timeline_entries'),
           ('dsn_ai_active_snapshot'), ('dsn_ai_chunks')
)
SELECT t.name, c.relrowsecurity AS rls_enabled,
    has_table_privilege('anon', c.oid, 'SELECT') AS anon_read,
    has_table_privilege('anon', c.oid, 'INSERT,UPDATE,DELETE,TRUNCATE') AS anon_any_write,
    has_table_privilege('authenticated', c.oid, 'INSERT,UPDATE,DELETE,TRUNCATE') AS authenticated_any_write
FROM targets t
LEFT JOIN pg_namespace n ON n.nspname = 'public'
LEFT JOIN pg_class c ON c.relnamespace = n.oid AND c.relname = t.name
ORDER BY t.name;

SELECT schemaname, tablename, policyname, cmd, roles
FROM pg_policies WHERE schemaname IN ('public', 'dsn_private')
ORDER BY schemaname, tablename, policyname;

-- The following technologies have demonstrable project use. Report, do not update.
SELECT category_id, id, stage
FROM public.skills
WHERE id IN ('fastapi','gemini','langchain','rag','postgres','supabase','pgvector','pytest','vercel','actions')
ORDER BY category_id,id;

SELECT count(*) AS active_snapshots FROM public.dsn_ai_active_snapshot;
SELECT count(*) AS approved_chunks FROM public.dsn_ai_chunks c
JOIN public.dsn_ai_active_snapshot a ON a.snapshot_id=c.snapshot_id;
COMMIT;
