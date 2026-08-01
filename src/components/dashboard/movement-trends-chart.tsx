import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import type { TrendPoint } from "@/services/dashboard"
import { formatDailyLabel } from "./format"

const chartConfig = {
  in: { label: "Stock In", color: "var(--color-chart-1)" },
  out: { label: "Stock Out", color: "var(--color-chart-5)" },
  adjustment: { label: "Adjustment", color: "var(--color-chart-3)" },
} satisfies ChartConfig

export function MovementTrendsChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No movement data yet
      </p>
    )
  }

  const chartData = data.map((point) => ({
    ...point,
    label: formatDailyLabel(point.date),
  }))

  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-64 w-full"
    >
      <BarChart data={chartData} margin={{ top: 4, left: 0, right: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={36}
          allowDecimals={false}
        />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar
          dataKey="in"
          fill="var(--color-chart-1)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
        <Bar
          dataKey="out"
          fill="var(--color-chart-5)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
        <Bar
          dataKey="adjustment"
          fill="var(--color-chart-3)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
      </BarChart>
    </ChartContainer>
  )
}
