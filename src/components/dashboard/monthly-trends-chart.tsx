import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import type { TrendPoint } from "@/services/dashboard"
import { formatMonthlyLabel } from "./format"

const chartConfig = {
  in: { label: "Stock In", color: "var(--color-chart-1)" },
  out: { label: "Stock Out", color: "var(--color-chart-5)" },
} satisfies ChartConfig

export function MonthlyTrendsChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No monthly data yet
      </p>
    )
  }

  const chartData = data.map((point) => ({
    ...point,
    label: formatMonthlyLabel(point.date),
  }))

  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-64 w-full"
    >
      <AreaChart data={chartData} margin={{ top: 4, left: 0, right: 0 }}>
        <defs>
          <linearGradient id="fillIn" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-chart-1)"
              stopOpacity={0.3}
            />
            <stop
              offset="95%"
              stopColor="var(--color-chart-1)"
              stopOpacity={0}
            />
          </linearGradient>
          <linearGradient id="fillOut" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-chart-5)"
              stopOpacity={0.3}
            />
            <stop
              offset="95%"
              stopColor="var(--color-chart-5)"
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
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
        <Area
          dataKey="in"
          type="monotone"
          stroke="var(--color-chart-1)"
          strokeWidth={2}
          fill="url(#fillIn)"
          dot={false}
        />
        <Area
          dataKey="out"
          type="monotone"
          stroke="var(--color-chart-5)"
          strokeWidth={2}
          fill="url(#fillOut)"
          dot={false}
        />
        <ChartLegend content={<ChartLegendContent />} />
      </AreaChart>
    </ChartContainer>
  )
}
