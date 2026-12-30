import { fromZonedTime, toZonedTime } from "date-fns-tz";

import {
    DASHBOARD_PERIOD_OPTIONS,
    DEFAULT_DASHBOARD_PERIOD
} from "./dashboardSettings.js";


const TIME_ZONE = "Europe/Berlin";

export const PERIODS = DASHBOARD_PERIOD_OPTIONS
    .map((option) => option.value);


export function normalizePeriod(
    period,
    fallback = DEFAULT_DASHBOARD_PERIOD
) {
    if (period === "all") {
        return "90d";
    }

    if (PERIODS.includes(period)) {
        return period;
    }

    return PERIODS.includes(fallback)
        ? fallback
        : DEFAULT_DASHBOARD_PERIOD;
}


function startOfDay(date, daysBack = 0) {
    const berlinDate = toZonedTime(date, TIME_ZONE);

    berlinDate.setHours(0, 0, 0, 0);
    berlinDate.setDate(berlinDate.getDate() - daysBack);

    return fromZonedTime(berlinDate, TIME_ZONE);
}


export function getPeriodRange(period, now = new Date()) {
    const selectedPeriod = normalizePeriod(period);
    const to = new Date(now);

    switch (selectedPeriod) {
        case "today":
            return {
                from: startOfDay(now),
                to
            };

        case "7d":
            return {
                from: startOfDay(now, 6),
                to
            };

        case "30d":
            return {
                from: startOfDay(now, 29),
                to
            };

        case "90d":
            return {
                from: startOfDay(now, 89),
                to
            };
    }
}