-- Run ONLY against a disposable PostgreSQL CI database after deployment migration.
-- No production database credentials or data are used.
BEGIN;
INSERT INTO dsn_private.deployment_quota_keys(scope,digest) VALUES
 ('web', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(repeat('a',64),'UTF8')), 'hex')),
 ('ai', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(repeat('b',64),'UTF8')), 'hex'));

SET LOCAL ROLE anon;
DO $$
DECLARE response jsonb;
BEGIN
    BEGIN
        PERFORM public.dsn_reserve_quota(repeat('c',64), 'web', repeat('d',64), 0);
        RAISE EXCEPTION 'Invalid quota token was accepted';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        PERFORM public.dsn_reserve_quota(repeat('a',64), 'generation', 'global', 1);
        RAISE EXCEPTION 'Web token authorized provider calls';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        PERFORM 1 FROM dsn_private.deployment_quota_keys;
        RAISE EXCEPTION 'Anonymous key-table read was accepted';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    FOR i IN 1..4 LOOP
        response := public.dsn_reserve_quota(repeat('b',64), 'chat', repeat('d',64), 20);
        IF response <> '{"allowed":true,"retry_after":0}'::jsonb THEN RAISE EXCEPTION 'Unexpected chat reservation denial'; END IF;
    END LOOP;
    response := public.dsn_reserve_quota(repeat('b',64), 'chat', repeat('d',64), 20);
    IF response->>'allowed' <> 'false' THEN RAISE EXCEPTION 'Peer limit failed'; END IF;
    FOR i IN 1..2 LOOP
        response := public.dsn_reserve_quota(repeat('b',64), 'generation', 'global', 20);
        IF response->>'allowed' <> 'true' THEN RAISE EXCEPTION 'Unexpected provider reservation denial'; END IF;
    END LOOP;
    response := public.dsn_reserve_quota(repeat('b',64), 'generation', 'global', 20);
    IF response->>'allowed' <> 'false' THEN RAISE EXCEPTION 'Global provider limit failed'; END IF;
END;
$$;
RESET ROLE;
ROLLBACK;
