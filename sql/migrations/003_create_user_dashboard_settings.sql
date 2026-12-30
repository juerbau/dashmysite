BEGIN;

CREATE TABLE public.user_dashboard_settings (
        user_id TEXT PRIMARY KEY
            REFERENCES auth."user" (id)
                ON DELETE CASCADE,

        default_period TEXT NOT NULL DEFAULT '7d',

        hidden_charts TEXT[] NOT NULL DEFAULT '{}',

        CONSTRAINT user_dashboard_settings_period_check
            CHECK (default_period IN (
                                      'today',
                                      '7d',
                                      '30d',
                                      '90d'
                )),

        CONSTRAINT user_dashboard_settings_charts_check
            CHECK (
                hidden_charts <@ ARRAY[
                    'pageviews',
                    'top_pages',
                    'referrers',
                    'devices',
                    'browsers',
                    'countries',
                    'operating_systems',
                    'languages'
                    ]::TEXT[]
        AND array_position(hidden_charts, NULL::TEXT) IS NULL
    )
    );

COMMIT;