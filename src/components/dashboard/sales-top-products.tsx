import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { SalesProductMetric } from "@/services/dashboard"
import { formatRs } from "./format"

export function SalesTopProducts({ products }: { products: SalesProductMetric[] }) {
  if (products.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No sales this month
      </p>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">#</TableHead>
          <TableHead>Product</TableHead>
          <TableHead className="text-right">Qty</TableHead>
          <TableHead className="text-right">Revenue</TableHead>
          <TableHead className="text-right">Profit</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((p, index) => (
          <TableRow key={p.product._id}>
            <TableCell className="font-mono text-muted-foreground">
              {index + 1}
            </TableCell>
            <TableCell>
              <p className="truncate font-medium">{p.product.name}</p>
              <p className="font-mono text-xs text-muted-foreground">
                {p.product.barcode}
              </p>
            </TableCell>
            <TableCell className="text-right font-mono tabular-nums">
              {p.quantity.toLocaleString()}
            </TableCell>
            <TableCell className="text-right font-mono tabular-nums">
              {formatRs(p.revenue)}
            </TableCell>
            <TableCell className="text-right font-mono tabular-nums">
              {formatRs(p.profit)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
