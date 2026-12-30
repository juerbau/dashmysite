export async function findDashboardSettings(userId, database) {
    const { rows } = await database.query(
        `
            SELECT
                default_period AS "defaultPeriod",
                hidden_charts AS "hiddenCharts"
            FROM public.user_dashboard_settings
            WHERE user_id = $1
            LIMIT 1;
        `,
        [userId]
    );

    return rows[0] ?? null;
}


export async function upsertDashboardSettings(
    userId,
    { defaultPeriod, hiddenCharts },
    database
) {
    const { rows } = await database.query(
        `
            INSERT INTO public.user_dashboard_settings (
                user_id,
                default_period,
                hidden_charts
            )
            VALUES ($1, $2, $3)
            ON CONFLICT (user_id)
            DO UPDATE SET
                default_period = EXCLUDED.default_period,
                hidden_charts = EXCLUDED.hidden_charts
            RETURNING
                default_period AS "defaultPeriod",
                hidden_charts AS "hiddenCharts";
        `,
        [userId, defaultPeriod, hiddenCharts]
    );

    return rows[0] ?? null;
}