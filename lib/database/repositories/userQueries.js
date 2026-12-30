export async function findAllUsersWithSites(database) {
    const { rows } = await database.query(`
        SELECT
            u.id,
            u.name,
            u.email,
            u.role,
            COALESCE(
                jsonb_agg(
                    jsonb_build_object(
                        'id', s.id::text,
                        'name', s.name,
                        'domain', s.domain
                    )
                    ORDER BY s.name, s.id
                ) FILTER (WHERE s.id IS NOT NULL),
                '[]'::jsonb
            ) AS sites
        FROM auth."user" AS u
        LEFT JOIN public.site_users AS su
            ON su.user_id = u.id
        LEFT JOIN public.sites AS s
            ON s.id = su.site_id
        GROUP BY u.id, u.name, u.email, u.role
        ORDER BY
            CASE WHEN u.role = 'admin' THEN 0 ELSE 1 END,
            u.name ASC,
            u.email ASC;
    `);

    return rows;
}


export async function findAssignableUsers(siteId, database) {
    const { rows } = await database.query(
        `
            SELECT
                u.id,
                u.name,
                u.email
            FROM auth."user" AS u
            WHERE u.role = 'user'
              AND NOT EXISTS (
                  SELECT 1
                  FROM public.site_users AS su
                  WHERE su.user_id = u.id
                    AND su.site_id = $1
              )
            ORDER BY u.name ASC, u.email ASC;
        `,
        [siteId]
    );

    return rows;
}


export async function findUserById(userId, database) {
    const { rows } = await database.query(
        `
            SELECT
                id,
                name,
                email,
                role
            FROM auth."user"
            WHERE id = $1
            LIMIT 1;
        `,
        [userId]
    );

    return rows[0] ?? null;
}

export async function deleteUserWithoutSites(userId, database) {
    const { rows } = await database.query(
        `
            DELETE FROM auth."user" AS u
            WHERE u.id = $1
              AND u.role = 'user'
              AND NOT EXISTS (
                  SELECT 1
                  FROM public.site_users AS su
                  WHERE su.user_id = u.id
              )
            RETURNING id;
        `,
        [userId]
    );

    const deletedUser = rows[0] ?? null;

    if (!deletedUser) {
        return null;
    }

    await database.query(
        `
            DELETE FROM auth.verification
            WHERE value = $1
              AND identifier LIKE 'reset-password:%';
        `,
        [userId]
    );

    return deletedUser;
}