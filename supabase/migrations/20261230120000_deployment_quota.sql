-- Additive deployment quota infrastructure. Apply only with owner approval.
-- No changes to existing portfolio data or embeddings.
CREATE TABLE dsn_private.deployment_quota_keys (
    scope text NOT NULL CHECK (scope IN ('web', 'ai')),
    digest text NOT NULL CHECK (digest ~ '^[0-9a-f]{64}$'),
    PRIMARY KEY (scope, digest)
);
CREATE TABLE dsn_private.deployment_quota_events (
    kind text NOT NULL CHECK (kind IN ('web', 'chat', 'generation', 'embedding')),
    peer text NOT NULL CHECK (peer = 'global' OR peer ~ '^[0-9a-f]{64}$'),
    created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    size integer NOT NULL CHECK (size BETWEEN 0 AND 150000)
);
CREATE INDEX deployment_quota_kind_time
    ON dsn_private.deployment_quota_events (kind, created_at);
CREATE INDEX deployment_quota_peer_time
    ON dsn_private.deployment_quota_events (kind, peer, created_at);

ALTER TABLE dsn_private.deployment_quota_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE dsn_private.deployment_quota_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dsn_private.deployment_quota_keys, dsn_private.deployment_quota_events
    FROM PUBLIC, anon, authenticated;

-- Only an authenticated server can reserve quota. PostgreSQL serializes all
-- reservations of a given kind, and checks BOTH global and peer counts atomically.
-- No raw IP, question, response, or plaintext token is stored. No arbitrary SQL.
CREATE FUNCTION public.dsn_reserve_quota(
    p_token text, p_kind text, p_peer text, p_size integer
) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    scope_value text;
    now_value timestamptz;
    minute_count bigint;
    day_count bigint;
    minute_bytes bigint;
    peer_minute bigint;
    peer_day bigint;
    day_first timestamptz;
    peer_first timestamptz;
    rpm integer;
    rpd integer;
    byte_limit integer;
    peer_rpm integer;
    peer_rpd integer;
    retry integer := 0;
BEGIN
    IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$'
        OR p_kind IS NULL OR p_kind NOT IN ('web', 'chat', 'generation', 'embedding')
        OR p_peer IS NULL OR p_size IS NULL OR p_size < 0 OR p_size > 150000
        OR (p_kind IN ('web', 'chat') AND p_peer !~ '^[0-9a-f]{64}$')
        OR (p_kind IN ('generation', 'embedding') AND p_peer <> 'global')
        OR (p_kind = 'web' AND p_size <> 0) THEN
        RAISE insufficient_privilege USING MESSAGE = 'Quota authorization failed';
    END IF;

    scope_value := CASE WHEN p_kind = 'web' THEN 'web' ELSE 'ai' END;
    IF NOT EXISTS (
        SELECT 1 FROM dsn_private.deployment_quota_keys k
        WHERE k.scope = scope_value
        AND k.digest = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8')), 'hex')
    ) THEN
        RAISE insufficient_privilege USING MESSAGE = 'Quota authorization failed';
    END IF;

    -- Conservative application caps; actual Gemini quotas must be checked in AI Studio.
    CASE p_kind
        WHEN 'web' THEN rpm := 120; rpd := 5000; byte_limit := 0; peer_rpm := 60; peer_rpd := 600;
        WHEN 'chat' THEN rpm := 10; rpd := 200; byte_limit := 40000; peer_rpm := 4; peer_rpd := 30;
        WHEN 'generation' THEN rpm := 2; rpd := 10; byte_limit := 32000; peer_rpm := 2; peer_rpd := 10;
        WHEN 'embedding' THEN rpm := 5; rpd := 20; byte_limit := 12000; peer_rpm := 5; peer_rpd := 20;
    END CASE;

    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('dsn:quota:' || p_kind, 0));
    now_value := pg_catalog.clock_timestamp();
    DELETE FROM dsn_private.deployment_quota_events
    WHERE kind = p_kind AND created_at <= now_value - INTERVAL '24 hours';

    SELECT count(*), min(created_at),
        count(*) FILTER (WHERE created_at > now_value - INTERVAL '60 seconds'),
        coalesce(sum(size) FILTER (WHERE created_at > now_value - INTERVAL '60 seconds'), 0),
        count(*) FILTER (WHERE peer = p_peer AND created_at > now_value - INTERVAL '60 seconds'),
        count(*) FILTER (WHERE peer = p_peer),
        min(created_at) FILTER (WHERE peer = p_peer)
    INTO day_count, day_first, minute_count, minute_bytes, peer_minute, peer_day, peer_first
    FROM dsn_private.deployment_quota_events WHERE kind = p_kind;

    IF day_count >= rpd THEN
        retry := greatest(retry, ceil(extract(epoch FROM (day_first + INTERVAL '24 hours' - now_value)))::integer);
    END IF;
    IF peer_day >= peer_rpd THEN
        retry := greatest(retry, ceil(extract(epoch FROM (peer_first + INTERVAL '24 hours' - now_value)))::integer);
    END IF;
    IF minute_count >= rpm OR peer_minute >= peer_rpm OR minute_bytes + p_size > byte_limit THEN
        retry := greatest(retry, 61);
    END IF;

    IF retry > 0 THEN
        RETURN pg_catalog.jsonb_build_object('allowed', false, 'retry_after', least(86401, retry));
    END IF;
    INSERT INTO dsn_private.deployment_quota_events(kind, peer, created_at, size)
    VALUES (p_kind, p_peer, now_value, p_size);
    RETURN pg_catalog.jsonb_build_object('allowed', true, 'retry_after', 0);
END;
$$;
REVOKE ALL ON FUNCTION public.dsn_reserve_quota(text, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dsn_reserve_quota(text, text, text, integer) TO anon;
NOTIFY pgrst, 'reload schema';
