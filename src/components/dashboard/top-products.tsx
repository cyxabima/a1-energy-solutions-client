import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ProductMetric } from "@/services/dashboard"
import { formatRs } from "./format"

export function TopProducts({ products }: { products: ProductMetric[] }) {
  if (products.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No products with stock yet
      </p>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">#</TableHead>
          <TableHead>Product</TableHead>
          <TableHead className="text-right">Stock</TableHead>
          <TableHead className="text-right">Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((p, index) => (
          <TableRow key={p._id}>
            <TableCell className="font-mono text-muted-foreground">
              {index + 1}
            </TableCell>
            <TableCell>
              <p className="truncate font-medium">{p.name}</p>
              <p className="font-mono text-xs text-muted-foreground">
                {p.barcode}
              </p>
            </TableCell>
            <TableCell
              className={cn(
                "text-right tabular-nums",
                p.currentStock <= 5 && "font-semibold text-destructive"
              )}
            >
              {p.currentStock}
            </TableCell>
            <TableCell className="text-right font-mono tabular-nums">
              {formatRs(p.totalValue)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
