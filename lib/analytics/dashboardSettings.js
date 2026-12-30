export const DASHBOARD_CHARTS = [
    { id: "pageviews", label: "Seitenaufrufe im Zeitverlauf" },
    { id: "top_pages", label: "Meistbesuchte Seiten" },
    { id: "referrers", label: "Besucherquellen" },
    { id: "devices", label: "Geräte" },
    { id: "browsers", label: "Browser" },
    { id: "countries", label: "Länder" },
    { id: "operating_systems", label: "Betriebssysteme" },
    { id: "languages", label: "Browsersprachen" }
];


export const DEFAULT_DASHBOARD_PERIOD = "7d";


export function getDefaultDashboardSettings() {
    return {
        defaultPeriod: DEFAULT_DASHBOARD_PERIOD,
        hiddenCharts: []
    };
}

export const DASHBOARD_PERIOD_OPTIONS = [
    { value: "today", label: "Heute", description: "heute" },
    { value: "7d", label: "7 Tage", description: "der letzten 7 Tage" },
    { value: "30d", label: "30 Tage", description: "der letzten 30 Tage" },
    { value: "90d", label: "90 Tage", description: "der letzten 90 Tage" }
];