import "server-only";

import { pool } from "@/lib/database/pool";
import { getDefaultDashboardSettings } from "@/lib/analytics/dashboardSettings";

import {
    findDashboardSettings,
    upsertDashboardSettings
} from "./dashboardSettingsQueries.js";


export async function getDashboardSettings(userId) {
    const settings = await findDashboardSettings(userId, pool);

    return settings ?? getDefaultDashboardSettings();
}


export async function saveDashboardSettings(userId, settings) {
    return await upsertDashboardSettings(
        userId,
        settings,
        pool
    );
}