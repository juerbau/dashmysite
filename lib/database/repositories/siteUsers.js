import { pool } from "@/lib/database/pool";

export async function findSitesByUserId(userId) {
    const { rows } = await pool.query(`
        SELECT s.id, s.name, s.domain, s.is_active
        FROM public.sites AS s
        INNER JOIN public.site_users AS su
            ON s.id = su.site_id
        WHERE su.user_id = $1
        ORDER BY s.name ASC;
    `, [userId]);

    return rows;
}

export async function hasSiteAccess(userId, siteId) {
    const { rows } = await pool.query(`
        SELECT EXISTS (
            SELECT 1
            FROM public.site_users
            WHERE user_id = $1
              AND site_id = $2
        ) AS has_access;
    `, [userId, siteId]);

    return rows[0].has_access;
}