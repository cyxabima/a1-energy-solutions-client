import { Cell, Pie, PieChart } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { BreakdownItem } from "@/services/dashboard"
import { formatRs } from "./format"

const PALETTE = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
]

interface BreakdownChartProps {
  items: BreakdownItem[]
}

interface PieDatum {
  name: string
  units: number
  value: number
}

export function BreakdownChart({ items }: BreakdownChartProps) {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No data yet
      </p>
    )
  }

  const chartData: PieDatum[] = items.map((item) => ({
    name: item.name,
    units: item.units,
    value: item.value,
  }))

  return (
    <div className="flex flex-col">
      <ChartContainer config={{}} className="aspect-auto h-48 w-full">
          <PieChart margin={{ top: 0, left: 0, right: 0 }}>
            <ChartTooltip
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value, _name, item) => {
                    const entry = (
                      item as { payload?: PieDatum } | undefined
                    )?.payload
                    return (
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-foreground">
                          {entry?.name ?? _name}
                        </span>
                        <span className="flex gap-1">
                          <span>{formatRs(Number(value))}</span>
                          <span className="text-muted-foreground">
                            · {entry?.units.toLocaleString() ?? 0} units
                          </span>
                        </span>
                      </div>
                    )
                  }}
                />
              }
            />
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={2}
              strokeWidth={0}
            >
              {chartData.map((item, index) => (
                <Cell
                  key={item.name}
                  fill={PALETTE[index % PALETTE.length]}
                />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      <ul className="mt-3 flex flex-col gap-1.5">
        {chartData.map((item, index) => (
          <li key={item.name} className="flex items-center gap-2 text-sm">
            <span
              className="size-2.5 shrink-0 rounded-sm"
              style={{
                backgroundColor: PALETTE[index % PALETTE.length],
              }}
            />
            <span className="truncate">{item.name}</span>
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
              {item.units.toLocaleString()} units
            </span>
            <span className="w-24 shrink-0 text-right font-mono text-xs tabular-nums">
              {formatRs(item.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
