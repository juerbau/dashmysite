import Link from "next/link";
import {normalizePeriod} from "@/lib/analytics/periods";
import {getSiteStats} from "@/lib/analytics/getSiteStats";
import {getTopPages} from "@/lib/analytics/getTopPages";
import {Card, CardContent} from "@/ui/components/shadcn/card";
import {Button} from "@/ui/components/shadcn/button";
import TopPages from "@/ui/components/analytics/TopPages";
import PageViews from "@/ui/components/analytics/PageViews";
import {getReferrerStats} from "@/lib/analytics/getReferrerStats";
import ReferrerStats from "@/ui/components/analytics/ReferrerStats";
import {getDeviceStats} from "@/lib/analytics/getDeviceStats";
import DeviceStats from "@/ui/components/analytics/DeviceStats";
import {getBrowserStats} from "@/lib/analytics/getBrowserStats";
import BrowserStats from "@/ui/components/analytics/BrowserStats";
import {getCountryStats} from "@/lib/analytics/getCountryStats";
import CountryStats from "@/ui/components/analytics/CountryStats";
import {getOperatingSystemStats} from "@/lib/analytics/getOperatingSystemStats";
import OperatingSystemStats from "@/ui/components/analytics/OperatingSystemStats";
import {getLanguageStats} from "@/lib/analytics/getLanguageStats";
import LanguageStats from "@/ui/components/analytics/LanguageStats";
import { notFound } from "next/navigation";
import isValidSiteId from "@/lib/validation/isValidSiteId";
import EditSiteNameDialog from "@/ui/components/EditSiteNameDialog";
import { DASHBOARD_PERIOD_OPTIONS } from "@/lib/analytics/dashboardSettings";
import { getSiteAccessUserId } from "@/lib/auth/siteAccess";
import { getDashboardSettings } from "@/lib/database/repositories/dashboardSettings";
import RefreshDashboardButton from "@/ui/components/analytics/RefreshDashboardButton";



export default async function DashboardPage({ params, searchParams }) {
    const { siteId: requestedSiteId } = await params;
    const { period: requestedPeriod } = await searchParams;

    if (!isValidSiteId(requestedSiteId)) {
        notFound();
    }

    const userId = await getSiteAccessUserId(requestedSiteId);

    if (!userId) {
        notFound();
    }

    const settings = await getDashboardSettings(userId);

    const period = normalizePeriod(
        requestedPeriod,
        settings.defaultPeriod
    );

    const hiddenCharts = new Set(settings.hiddenCharts);

    const isChartVisible = (chartId) =>
        !hiddenCharts.has(chartId);

    const site = await getSiteStats(requestedSiteId, period);

    if (!site) {
        return <p>Website nicht gefunden.</p>;
    }

    const siteId = site.site_id;

    const topPages = isChartVisible("top_pages")
        ? await getTopPages(siteId, period)
        : null;

    const referrerStats = isChartVisible("referrers")
        ? await getReferrerStats(siteId, period)
        : null;

    const deviceStats = isChartVisible("devices")
        ? await getDeviceStats(siteId, period)
        : null;

    const browserStats = isChartVisible("browsers")
        ? await getBrowserStats(siteId, period)
        : null;

    const countryStats = isChartVisible("countries")
        ? await getCountryStats(siteId, period)
        : null;

    const operatingSystemStats = isChartVisible("operating_systems")
        ? await getOperatingSystemStats(siteId, period)
        : null;

    const languageStats = isChartVisible("languages")
        ? await getLanguageStats(siteId, period)
        : null;


    const hasVisibleDetails = [
        topPages,
        referrerStats,
        deviceStats,
        browserStats,
        countryStats,
        operatingSystemStats,
        languageStats
    ].some((stats) => stats !== null);

    const periodLabel = DASHBOARD_PERIOD_OPTIONS
        .find((option) => option.value === period)
        .description;


    return (
        <main className="flex flex-col gap-4">

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="min-w-0 break-words text-3xl font-semibold tracking-tight">
                            {site.site_name}
                        </h1>

                        <EditSiteNameDialog
                            siteId={siteId}
                            siteName={site.site_name}
                            siteDomain={site.domain}
                        />
                    </div>

                    <p className="mt-2 text-lg text-muted-foreground">
                        Deine Website-Statistiken - {periodLabel}
                    </p>
                    {!site.is_active && (
                        <p className="mt-2 text-sm text-muted-foreground">
                            Tracking inaktiv – es werden keine neuen
                            Besucherstatistiken erfasst.
                        </p>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-wrap items-center gap-1 rounded-lg border p-1">
                        {DASHBOARD_PERIOD_OPTIONS.map((option) => (
                            <Button
                                key={option.value}
                                variant={period === option.value ? "secondary" : "ghost"}
                                size="sm"
                                className="cursor-pointer"
                                asChild
                            >
                                <Link href={`/dashboard/${siteId}?period=${option.value}`}>
                                    {option.label}
                                </Link>
                            </Button>
                        ))}
                    </div>

                    <RefreshDashboardButton />
                </div>
            </div>


            <div className="grid gap-4">
                <Card>
                    <CardContent className="grid grid-cols-2 gap-4">
                        <div>
                            <div className="text-3xl font-bold">
                                {site.total_visits}
                            </div>
                            <div className="text-sm text-muted-foreground">
                                Besuche
                            </div>
                        </div>

                        <div>
                            <div className="text-3xl font-bold">
                                {site.total_pageviews}
                            </div>
                            <div className="text-sm text-muted-foreground">
                                Seitenaufrufe
                            </div>
                        </div>

                    </CardContent>
                </Card>

                {isChartVisible("pageviews") && (
                    <PageViews
                        period={period}
                        siteId={siteId}
                    />
                )}
            </div>
            {hasVisibleDetails && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {topPages !== null && (
                        <TopPages topPages={topPages} />
                    )}

                    {referrerStats !== null && (
                        <ReferrerStats referrerStats={referrerStats} />
                    )}

                    {deviceStats !== null && (
                        <DeviceStats deviceStats={deviceStats} />
                    )}

                    {browserStats !== null && (
                        <BrowserStats browserStats={browserStats} />
                    )}

                    {countryStats !== null && (
                        <CountryStats countryStats={countryStats} />
                    )}

                    {operatingSystemStats !== null && (
                        <OperatingSystemStats
                            operatingSystemStats={operatingSystemStats}
                        />
                    )}

                    {languageStats !== null && (
                        <LanguageStats languageStats={languageStats} />
                    )}
                </div>
            )}
        </main>
    );
}
