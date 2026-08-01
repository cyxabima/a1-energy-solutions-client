import { Link } from "@tanstack/react-router"
import { IconArrowRight } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import type { RecentMovement } from "@/services/dashboard"
import type { StockMovementType } from "@/services/stock"
import { formatDateTime } from "./format"

const TYPE_LABELS: Record<StockMovementType, string> = {
  IN: "Stock In",
  OUT: "Stock Out",
  ADJUSTMENT: "Adjustment",
  TRANSFER: "Transfer",
}

const TYPE_VARIANT: Record<
  StockMovementType,
  "default" | "destructive" | "secondary" | "outline"
> = {
  IN: "default",
  OUT: "destructive",
  ADJUSTMENT: "secondary",
  TRANSFER: "outline",
}

export function RecentMovements({ movements }: { movements: RecentMovement[] }) {
  if (movements.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No recent movements
      </p>
    )
  }

  return (
    <ul className="flex flex-col">
      {movements.map((m) => (
        <li
          key={m._id}
          className="flex items-center gap-3 border-b py-3 last:border-b-0"
        >
          <Badge variant={TYPE_VARIANT[m.type]}>
            {TYPE_LABELS[m.type]}
          </Badge>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{m.product.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {m.reason || m.product.barcode} · {m.createdBy.name}
            </p>
          </div>
          <div className="flex flex-col items-end gap-0.5">
            <span className="font-mono text-sm font-medium tabular-nums">
              {m.quantity}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatDateTime(m.createdAt)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function RecentMovementsFooter() {
  return (
    <Link
      to="/inventory-movements"
      className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      View all movements <IconArrowRight className="size-4" />
    </Link>
  )
}
