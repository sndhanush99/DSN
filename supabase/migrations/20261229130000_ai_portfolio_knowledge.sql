-- DSN Phase 6: additive, versioned, approved-public RAG corpus.
-- Apply once via Supabase migration push, or via SQL Editor and record as applied.
-- No changes to the original seven portfolio tables.
CREATE TABLE dsn_private.ai_snapshots (
    snapshot_id text PRIMARY KEY CHECK (snapshot_id ~ '^[0-9a-f]{64}$'),
    embedding_model text NOT NULL CHECK (embedding_model = 'gemini-embedding-2'),
    embedding_dimensions integer NOT NULL CHECK (embedding_dimensions = 768),
    format_version text NOT NULL CHECK (format_version = 'dsn-rag-v1'),
    chunk_count integer NOT NULL CHECK (chunk_count BETWEEN 1 AND 1000),
    created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE dsn_private.ai_snapshots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dsn_private.ai_snapshots FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dsn_ai_active_snapshot (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    snapshot_id text NOT NULL REFERENCES dsn_private.ai_snapshots(snapshot_id)
);
CREATE TABLE public.dsn_ai_chunks (
    snapshot_id text NOT NULL REFERENCES dsn_private.ai_snapshots(snapshot_id),
    chunk_id text NOT NULL CHECK (chunk_id ~ '^[0-9a-f]{64}$'),
    source_table text NOT NULL CHECK (source_table IN (
        'profiles', 'profile_identities', 'projects', 'skills', 'timeline_entries'
    )),
    source_id text NOT NULL CHECK (char_length(source_id) BETWEEN 1 AND 250),
    section text NOT NULL CHECK (section IN (
        'profile', 'projects', 'skills', 'experience', 'education', 'certifications'
    )),
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 250),
    content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 1400),
    ordinal integer NOT NULL CHECK (ordinal >= 0),
    embedding extensions.vector(768) NOT NULL
        CHECK (extensions.vector_norm(embedding) BETWEEN 0.999 AND 1.001),
    PRIMARY KEY (snapshot_id, chunk_id)
);
-- PK starts with snapshot_id, supporting the exact search of the active corpus.
ALTER TABLE public.dsn_ai_active_snapshot ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsn_ai_chunks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dsn_ai_active_snapshot, public.dsn_ai_chunks
FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.dsn_ai_active_snapshot, public.dsn_ai_chunks
TO anon, authenticated;
-- Approved active documents (including derived vectors) are intentionally public-read.
CREATE POLICY dsn_ai_active_read ON public.dsn_ai_active_snapshot
FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY dsn_ai_chunks_active_read ON public.dsn_ai_chunks
FOR SELECT TO anon, authenticated USING (
    EXISTS (
        SELECT 1 FROM public.dsn_ai_active_snapshot a
        WHERE a.snapshot_id = dsn_ai_chunks.snapshot_id
    )
);

-- Permit the existing vector type/operator schema lookup; no object write grants.
GRANT USAGE ON SCHEMA extensions TO anon, authenticated;

-- SECURITY INVOKER preserves caller permissions and RLS.
CREATE FUNCTION public.dsn_match_ai_chunks(
    query_embedding extensions.vector,
    match_count integer DEFAULT 5
)
RETURNS TABLE (
    chunk_id text, source_table text, source_id text, section text,
    title text, content text, similarity double precision
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    SELECT c.chunk_id, c.source_table, c.source_id, c.section, c.title,
           c.content, 1 - (c.embedding OPERATOR(extensions.<=>) query_embedding)
    FROM public.dsn_ai_chunks c
    JOIN public.dsn_ai_active_snapshot a ON a.snapshot_id = c.snapshot_id
    WHERE extensions.vector_dims(query_embedding) = 768
      AND extensions.vector_norm(query_embedding) BETWEEN 0.999 AND 1.001
    ORDER BY c.embedding OPERATOR(extensions.<=>) query_embedding, c.chunk_id
    LIMIT greatest(1, least(coalesce(match_count, 5), 10))
$$;
REVOKE ALL ON FUNCTION public.dsn_match_ai_chunks(extensions.vector, integer)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dsn_match_ai_chunks(extensions.vector, integer)
TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
