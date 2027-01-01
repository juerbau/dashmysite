import "server-only";

import { DASHBOARD_CHARTS } from "@/lib/analytics/dashboardSettings";
import { getTopPages } from "@/lib/analytics/getTopPages";
import { getReferrerStats } from "@/lib/analytics/getReferrerStats";
import { getDeviceStats } from "@/lib/analytics/getDeviceStats";
import { getBrowserStats } from "@/lib/analytics/getBrowserStats";
import { getCountryStats } from "@/lib/analytics/getCountryStats";
import { getOperatingSystemStats } from "@/lib/analytics/getOperatingSystemStats";
import { getLanguageStats } from "@/lib/analytics/getLanguageStats";


const referrerLabels = {
    google: "Google",
    instagram: "Instagram",
    facebook: "Facebook",
    direct: "Direkt",
    other: "Andere",
};

const deviceLabels = {
    desktop: "Desktop",
    mobile: "Smartphone",
    tablet: "Tablet",
    unknown: "Unbekannt",
};

const browserLabels = {
    Chrome: "Google Chrome",
    Other: "Andere",
};

const countryLabels = new Intl.DisplayNames(
    ["de"],
    { type: "region" }
);

const languageLabels = new Intl.DisplayNames(
    ["de"],
    { type: "language" }
);


function getDisplayName(value, pattern, displayNames) {

    if (!pattern.test(value ?? "")) {
        return "Unbekannt";
    }

    try {
        return displayNames.of(value) ?? "Unbekannt";
    } catch {
        return "Unbekannt";
    }
}


const chartDefinitions = {
    top_pages: {
        load: getTopPages,
        keyField: "pathname",
        valueField: "pageviews",
        emptyMessage: "Keine Seitenaufrufe im ausgewählten Zeitraum."
    },

    referrers: {
        load: getReferrerStats,
        keyField: "source",
        valueField: "visits",
        formatLabel: value => referrerLabels[value] ?? value,
        emptyMessage: "Keine Besucherquellen im ausgewählten Zeitraum."
    },

    devices: {
        load: getDeviceStats,
        keyField: "device_type",
        valueField: "visits",
        formatLabel: value => deviceLabels[value] ?? value,
        emptyMessage: "Keine Geräte im ausgewählten Zeitraum."
    },

    browsers: {
        load: getBrowserStats,
        keyField: "browser",
        valueField: "visits",
        formatLabel: value => browserLabels[value] ?? value,
        emptyMessage: "Keine Browserdaten im ausgewählten Zeitraum."
    },

    countries: {
        load: getCountryStats,
        keyField: "country",
        valueField: "visits",
        formatLabel: value => getDisplayName(
            value,
            /^[A-Z]{2}$/,
            countryLabels
        ),
        emptyMessage: "Keine Länderdaten im ausgewählten Zeitraum."
    },

    operating_systems: {
        load: getOperatingSystemStats,
        keyField: "operating_system",
        valueField: "visits",
        formatLabel: value => value === "Other" ? "Andere" : value,
        emptyMessage: "Keine Betriebssysteme im ausgewählten Zeitraum."
    },

    languages: {
        load: getLanguageStats,
        keyField: "language",
        valueField: "visits",
        formatLabel: value => getDisplayName(
            value,
            /^[a-z]{2,3}$/,
            languageLabels
        ),
        emptyMessage: "Keine Browsersprachen im ausgewählten Zeitraum."
    }
};


export async function getDashboardDetailCharts(
    siteId,
    period,
    hiddenCharts
) {

    const charts = [];

    for (const chart of DASHBOARD_CHARTS) {

        const definition = chartDefinitions[chart.id];

        if (!definition || hiddenCharts.has(chart.id)) {
            continue;
        }

        const rows = await definition.load(siteId, period);

        charts.push({
            id: chart.id,
            title: chart.label,
            emptyMessage: definition.emptyMessage,
            items: rows.map(row => {
                const key = row[definition.keyField];

                return {
                    id: key,
                    label: definition.formatLabel
                        ? definition.formatLabel(key)
                        : key,
                    value: row[definition.valueField]
                };
            })
        });
    }

    return charts;
}