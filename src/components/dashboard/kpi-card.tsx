import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"

interface KpiCardProps {
  label: string
  value: string
  accent?: "default" | "destructive"
}

export function KpiCard({ label, value, accent = "default" }: KpiCardProps) {
  return (
    <Card className="gap-0">
      <CardContent className="flex flex-col gap-1.5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p
          className={cn(
            "font-heading text-3xl font-bold tracking-tight tabular-nums",
            accent === "destructive" && "text-destructive"
          )}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  )
}
