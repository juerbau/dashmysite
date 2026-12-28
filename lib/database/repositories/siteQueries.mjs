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