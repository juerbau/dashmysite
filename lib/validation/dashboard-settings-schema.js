import { z } from "zod";

import {
    DASHBOARD_CHARTS,
    DASHBOARD_PERIOD_OPTIONS
} from "../analytics/dashboardSettings.js";


const chartIds = DASHBOARD_CHARTS.map((chart) => chart.id);
const periods = DASHBOARD_PERIOD_OPTIONS.map((option) => option.value);


export const dashboardSettingsSchema = z.object({
    defaultPeriod: z.enum(periods),

    hiddenCharts: z.array(z.enum(chartIds))
        .max(chartIds.length)
        .transform((values) =>
            chartIds.filter((id) => values.includes(id))
        )
});