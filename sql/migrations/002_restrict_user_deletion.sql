BEGIN;

ALTER TABLE public.site_users
DROP CONSTRAINT site_users_user_id_fkey,
    ADD CONSTRAINT site_users_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES auth."user" (id)
        ON DELETE RESTRICT;

COMMIT;