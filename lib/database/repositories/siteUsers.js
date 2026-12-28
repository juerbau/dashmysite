import { pool } from "@/lib/database/pool";
import {
    findUsersBySiteId as queryUsersBySiteId,
    assignUserToSite as queryAssignUserToSite,
    findUserByEmail as queryUserByEmail,
    removeUserFromSite as queryRemoveUserFromSite
} from "./siteUserQueries.mjs";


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


export async function findUsersBySiteId(siteId) {
    return await queryUsersBySiteId(siteId, pool);
}

export async function assignUserToSite(userId, siteId) {
    return await queryAssignUserToSite(userId, siteId, pool);
}

export async function findUserByEmail(email) {
    return await queryUserByEmail(email, pool);
}

export async function removeUserFromSite(userId, siteId) {
    return await queryRemoveUserFromSite(userId, siteId, pool);
}
