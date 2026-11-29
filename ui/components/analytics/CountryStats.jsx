import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/ui/components/shadcn/card";
import StatsBar from "@/ui/components/analytics/StatsBar";

export default function CountryStats({countryStats}) {

    const maxVisits = countryStats[0]?.visits ?? 0;

    const countryLabels = new Intl.DisplayNames(
        ["de"],
        {type: "region"}
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Länder</CardTitle>
            </CardHeader>

            <CardContent>
                {maxVisits ?

                    countryStats.map((country) => {

                            let label = "Unbekannt";
                            if (/^[A-Z]{2}$/.test(country.country ?? "")) {
                                try {
                                    label = countryLabels.of(country.country);
                                } catch {
                                    label = "Unbekannt";
                                }
                            }

                            const percent = maxVisits > 0
                                ? (country.visits / maxVisits) * 100
                                : 0;

                            return (
                                <StatsBar
                                    key={country.country}
                                    label={label}
                                    value={country.visits}
                                    percent={percent}
                                />
                            );
                        }
                    ) :

                    <p className="pl-10">Keine Länderdaten im ausgewählten Zeitraum.</p>
                }
            </CardContent>
        </Card>
    );

}