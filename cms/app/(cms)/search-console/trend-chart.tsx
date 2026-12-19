"use client"

import { format, parseISO } from "date-fns"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import type { PerformanceRow } from "@/lib/search-console"

const config = {
  clicks: { label: "Clicks", color: "var(--color-chart-1)" },
  impressions: { label: "Impressions", color: "var(--color-chart-2)" },
} satisfies ChartConfig

/** Clicks and impressions per day, each on its own scale (impressions run far higher). */
export function TrendChart({ rows }: { rows: PerformanceRow[] }) {
  const data = rows.map((r) => ({ date: r.key, clicks: r.clicks, impressions: r.impressions }))
  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <LineChart data={data} margin={{ left: 4, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          minTickGap={32}
          tickFormatter={(d: string) => format(parseISO(d), "d MMM")}
        />
        <YAxis yAxisId="clicks" tickLine={false} axisLine={false} width={40} />
        <YAxis yAxisId="impressions" orientation="right" tickLine={false} axisLine={false} width={48} />
        <ChartTooltip
          content={<ChartTooltipContent labelFormatter={(d) => format(parseISO(String(d)), "EEE d MMM yyyy")} />}
        />
        <Line yAxisId="clicks" dataKey="clicks" type="monotone" stroke="var(--color-clicks)" strokeWidth={2} dot={false} />
        <Line
          yAxisId="impressions"
          dataKey="impressions"
          type="monotone"
          stroke="var(--color-impressions)"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ChartContainer>
  )
}
