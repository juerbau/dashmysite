BEGIN;

LOCK TABLE public.sessions IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.sessions) THEN
        RAISE EXCEPTION
            'Upgrade aborted: sessions table is not empty.';
END IF;
END;
$$;

ALTER TABLE public.sessions
ALTER COLUMN match_key TYPE UUID
        USING (match_key::text::uuid),
    DROP CONSTRAINT sessions_referrer_type_valid,
    DROP COLUMN referrer_domain,
    DROP COLUMN referrer_type,
    ADD COLUMN referrer_source VARCHAR(30);

COMMIT;