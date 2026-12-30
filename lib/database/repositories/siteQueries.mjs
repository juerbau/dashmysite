export async function findSiteById(siteId, database) {
    const { rows } = await database.query(
        `
            SELECT
                id,
                name,
                domain,
                site_key,
                is_active,
                created_at
            FROM sites
            WHERE id = $1
            LIMIT 1;
        `,
        [siteId]
    );

    return rows[0] ?? null;
}


export async function updateSiteName(
    { siteId, name, userId, isAdmin },
    database
) {
    const { rows } = await database.query(
        `
            UPDATE public.sites AS s
            SET name = $2
            WHERE s.id = $1
              AND (
                  $4::boolean
                  OR EXISTS (
                      SELECT 1
                      FROM public.site_users AS su
                      WHERE su.site_id = s.id
                        AND su.user_id = $3
                  )
              )
            RETURNING id, name;
        `,
        [siteId, name, userId, isAdmin]
    );

    return rows[0] ?? null;
}


export async function setSiteActive(siteId, isActive, database) {
    const { rows } = await database.query(
        `
            UPDATE public.sites
            SET is_active = $2
            WHERE id = $1
            RETURNING id, is_active;
        `,
        [siteId, isActive]
    );

    return rows[0] ?? null;
}
