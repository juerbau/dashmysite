BEGIN;

CREATE TABLE public.site_users (
                                   user_id TEXT NOT NULL,
                                   site_id BIGINT NOT NULL,

                                   PRIMARY KEY (user_id, site_id),

                                   FOREIGN KEY (user_id)
                                       REFERENCES auth."user" (id)
                                       ON DELETE CASCADE,

                                   FOREIGN KEY (site_id)
                                       REFERENCES public.sites (id)
                                       ON DELETE CASCADE
);

CREATE INDEX idx_site_users_site_id
    ON public.site_users (site_id);

COMMIT;