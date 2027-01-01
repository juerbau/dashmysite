import Link from "next/link";
import {notFound} from "next/navigation";
import {normalizePeriod} from "@/lib/analytics/periods";
import {getSiteStats} from "@/lib/analytics/getSiteStats";
import isValidSiteId from "@/lib/validation/isValidSiteId";
import {DASHBOARD_PERIOD_OPTIONS} from "@/lib/analytics/dashboardSettings";
import {getSiteAccessUserId} from "@/lib/auth/siteAccess";
import {getDashboardSettings} from "@/lib/database/repositories/dashboardSettings";
import {getDashboardDetailCharts} from "@/lib/analytics/getDashboardDetailCharts";
import {Card, CardContent} from "@/ui/components/shadcn/card";
import {Button} from "@/ui/components/shadcn/button";
import RefreshDashboardButton from "@/ui/components/analytics/RefreshDashboardButton";
import EditSiteNameDialog from "@/ui/components/EditSiteNameDialog";
import PageViews from "@/ui/components/analytics/PageViews";
import StatsBarList from "@/ui/components/analytics/StatsBarList";


export default async function DashboardPage({params, searchParams}) {
    const {siteId: requestedSiteId} = await params;
    const {period: requestedPeriod} = await searchParams;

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

    const detailCharts = await getDashboardDetailCharts(
        siteId,
        period,
        hiddenCharts
    );


    const periodLabel = DASHBOARD_PERIOD_OPTIONS
        .find((option) => option.value === period)
        .description;


    return (
        <main className="flex flex-col gap-4">

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="min-w-0 wrap-break-word text-3xl font-semibold tracking-tight">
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

                    <RefreshDashboardButton/>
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
            {detailCharts.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {detailCharts.map(chart => (
                        <StatsBarList
                            key={chart.id}
                            title={chart.title}
                            items={chart.items}
                            emptyMessage={chart.emptyMessage}
                        />
                    ))}
                </div>
            )}
        </main>
    );
}
