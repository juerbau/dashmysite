"use client";

import { useId, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/ui/components/shadcn/card";
import { Button } from "@/ui/components/shadcn/button";
import StatsBar from "@/ui/components/analytics/StatsBar";

const INITIAL_LIMIT = 5;

export default function StatsBarList({ title, items, emptyMessage }) {

    const [expanded, setExpanded] = useState(false);
    const listId = useId();

    const maxValue = items[0]?.value ?? 0;
    const canExpand = items.length > INITIAL_LIMIT;

    const visibleItems = expanded
        ? items
        : items.slice(0, INITIAL_LIMIT);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>

            <CardContent>
                {maxValue > 0 ? (
                    <>
                        <div id={listId}>
                            {visibleItems.map((item) => (
                                <StatsBar
                                    key={item.id}
                                    label={item.label}
                                    value={item.value}
                                    percent={(item.value / maxValue) * 100}
                                />
                            ))}
                        </div>

                        {canExpand && (
                            <div className="mt-4 flex justify-center">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground"
                                    aria-expanded={expanded}
                                    aria-controls={listId}
                                    onClick={() => setExpanded(prev => !prev)}
                                >
                                    {expanded ? (
                                        <>
                                            Weniger anzeigen
                                            <ChevronUp />
                                        </>
                                    ) : (
                                        <>
                                            Mehr anzeigen
                                            <ChevronDown />
                                        </>
                                    )}
                                </Button>
                            </div>
                        )}
                    </>
                ) : (
                    <p className="pl-10">{emptyMessage}</p>
                )}
            </CardContent>
        </Card>
    );
}