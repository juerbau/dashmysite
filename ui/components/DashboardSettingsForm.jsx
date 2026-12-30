"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { Button } from "@/ui/components/shadcn/button";
import { Label } from "@/ui/components/shadcn/label";

import { updateDashboardSettings } from "@/lib/actions/settingsActions";

import {
    DASHBOARD_CHARTS,
    DASHBOARD_PERIOD_OPTIONS,
    getDefaultDashboardSettings
} from "@/lib/analytics/dashboardSettings";


function sameSettings(first, second) {
    return (
        first.defaultPeriod === second.defaultPeriod &&
        first.hiddenCharts.length === second.hiddenCharts.length &&
        first.hiddenCharts.every((id) =>
            second.hiddenCharts.includes(id)
        )
    );
}


export default function DashboardSettingsForm({ settings }) {
    const [state, formAction, isPending] = useActionState(
        updateDashboardSettings,
        null
    );

    const [draft, setDraft] = useState(settings);
    const [showFeedback, setShowFeedback] = useState(false);

    const periodId = useId();

    const hasChanged = !sameSettings(draft, settings);

    const isDefault = sameSettings(
        draft,
        getDefaultDashboardSettings()
    );


    function changePeriod(defaultPeriod) {
        setDraft((previous) => ({
            ...previous,
            defaultPeriod
        }));

        setShowFeedback(false);
    }


    function toggleChart(chartId) {
        setDraft((previous) => ({
            ...previous,
            hiddenCharts: previous.hiddenCharts.includes(chartId)
                ? previous.hiddenCharts.filter((id) => id !== chartId)
                : [...previous.hiddenCharts, chartId]
        }));

        setShowFeedback(false);
    }


    function resetToDefault() {
        setDraft(getDefaultDashboardSettings());
        setShowFeedback(false);
    }


    function discardChanges() {
        setDraft(settings);
        setShowFeedback(false);
    }

    function handleSubmit(event) {
        event.preventDefault();

        if (isPending || !hasChanged) {
            return;
        }

        const formData = new FormData(event.currentTarget);

        setShowFeedback(true);

        startTransition(() => {
            formAction(formData);
        });
    }


    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-6"
        >
            <div className="space-y-2">
                <Label htmlFor={periodId}>
                    Standardzeitraum
                </Label>

                <select
                    id={periodId}
                    name="defaultPeriod"
                    value={draft.defaultPeriod}
                    onChange={(event) =>
                        changePeriod(event.target.value)
                    }
                    disabled={isPending}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:max-w-xs"
                >
                    {DASHBOARD_PERIOD_OPTIONS.map((option) => (
                        <option
                            key={option.value}
                            value={option.value}
                        >
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>

            <fieldset
                disabled={isPending}
                className="space-y-3"
            >
                <legend className="text-sm font-medium">
                    Angezeigte Statistiken
                </legend>

                <p className="text-sm text-muted-foreground">
                    Besuche und Seitenaufrufe werden immer angezeigt.
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                    {DASHBOARD_CHARTS.map((chart) => (
                        <label
                            key={chart.id}
                            className="flex items-center gap-3 text-sm"
                        >
                            <input
                                type="checkbox"
                                checked={
                                    !draft.hiddenCharts.includes(chart.id)
                                }
                                onChange={() => toggleChart(chart.id)}
                                className="size-4 shrink-0 accent-violet-500"
                            />

                            <span>{chart.label}</span>
                        </label>
                    ))}
                </div>
            </fieldset>

            {draft.hiddenCharts.map((chartId) => (
                <input
                    key={chartId}
                    type="hidden"
                    name="hiddenCharts"
                    value={chartId}
                />
            ))}

            {showFeedback && !isPending && state && (
                <p
                    role={state.success ? "status" : "alert"}
                    className={
                        state.success
                            ? "text-sm text-emerald-500"
                            : "text-sm text-destructive"
                    }
                >
                    {state.message}
                </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <Button
                    type="button"
                    variant="ghost"
                    disabled={isPending || isDefault}
                    onClick={resetToDefault}
                >
                    Standard wiederherstellen
                </Button>

                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isPending || !hasChanged}
                        onClick={discardChanges}
                    >
                        Verwerfen
                    </Button>

                    <Button
                        type="submit"
                        disabled={isPending || !hasChanged}
                    >
                        {isPending
                            ? "Wird gespeichert..."
                            : "Speichern"}
                    </Button>
                </div>
            </div>
        </form>
    );
}