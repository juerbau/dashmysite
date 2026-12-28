export async function findUsersBySiteId(siteId, database) {
    const { rows } = await database.query(
        `
            SELECT
                u.id,
                u.name,
                u.email,
                u.role
            FROM public.site_users AS su
            INNER JOIN auth."user" AS u
                ON u.id = su.user_id
            WHERE su.site_id = $1
            ORDER BY u.name ASC, u.email ASC;
        `,
        [siteId]
    );

    return rows;
}


export async function assignUserToSite(userId, siteId, database) {
    const { rows } = await database.query(
        `
            INSERT INTO public.site_users (user_id, site_id)
            VALUES ($1, $2)
            ON CONFLICT (user_id, site_id) DO NOTHING
            RETURNING user_id, site_id;
        `,
        [userId, siteId]
    );

    return rows[0] ?? null;
}


export async function findUserByEmail(email, database) {
    const { rows } = await database.query(
        `
            SELECT
                id,
                name,
                email,
                role
            FROM auth."user"
            WHERE email = $1
            LIMIT 1;
        `,
        [email]
    );

    return rows[0] ?? null;
}


export async function removeUserFromSite(userId, siteId, database) {
    const { rows } = await database.query(
        `
            DELETE FROM public.site_users
            WHERE user_id = $1
              AND site_id = $2
            RETURNING user_id, site_id;
        `,
        [userId, siteId]
    );

    return rows[0] ?? null;
}
