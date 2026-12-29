-- Enable vector storage and similarity search for future RAG integration.

CREATE EXTENSION IF NOT EXISTS vector
WITH SCHEMA extensions;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_extension e
        JOIN pg_namespace n
            ON n.oid = e.extnamespace
        WHERE e.extname = 'vector'
          AND n.nspname = 'extensions'
    ) THEN
        RAISE EXCEPTION 'pgvector extension validation failed';
    END IF;
END;
$$;