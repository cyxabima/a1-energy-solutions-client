import { IconAlertTriangle } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import type { ProductMetric } from "@/services/dashboard"
import { formatRs } from "./format"

export function LowStockList({ products }: { products: ProductMetric[] }) {
  if (products.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        All products are well stocked
      </p>
    )
  }

  return (
    <ul className="flex flex-col">
      {products.map((p) => (
        <li
          key={p._id}
          className="flex items-center gap-3 border-b py-3 last:border-b-0"
        >
          <IconAlertTriangle className="size-5 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{p.name}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {p.barcode}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant="destructive">
              {p.currentStock} left
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {formatRs(p.totalValue)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}
