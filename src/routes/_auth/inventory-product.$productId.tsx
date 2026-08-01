import { useState, useEffect } from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"
import {
  IconArrowLeft,
  IconPackage,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react"
import { getProductStock } from "@/services/stock"
import type { StockProductDetail } from "@/services/stock"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export const Route = createFileRoute("/_auth/inventory-product/$productId")({
  component: ProductStockPage,
})

const TYPE_LABELS: Record<string, string> = {
  IN: "Stock In",
  OUT: "Stock Out",
  ADJUSTMENT: "Adjustment",
  TRANSFER: "Transfer",
}

const TYPE_VARIANT: Record<string, "default" | "destructive" | "secondary" | "outline"> = {
  IN: "default",
  OUT: "destructive",
  ADJUSTMENT: "secondary",
  TRANSFER: "outline",
}

function ProductStockPage() {
  const navigate = useNavigate()
  const { productId } = Route.useParams()

  const [data, setData] = useState<StockProductDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [movementPage, setMovementPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    let cancelled = false
    getProductStock(productId)
      .then((res) => { if (!cancelled) setData(res) })
      .catch(() => { if (!cancelled) toast.error("Failed to load product stock") })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [productId])

  const movements = data?.movements ?? []
  const totalMovementPages = Math.ceil(movements.length / pageSize)
  const pagedMovements = movements.slice((movementPage - 1) * pageSize, movementPage * pageSize)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" onClick={() => navigate({ to: "/inventory" })}>
          <IconArrowLeft />
        </Button>
        {isLoading ? (
          <Skeleton className="h-8 w-48" />
        ) : data ? (
          <div className="flex items-center gap-3">
            <IconPackage className="size-6 text-muted-foreground" />
            <h1 className="font-heading text-2xl font-bold">{data.product.name}</h1>
            <Badge variant="outline" className="font-mono text-xs">{data.product.barcode}</Badge>
          </div>
        ) : (
          <p className="text-muted-foreground">Product not found</p>
        )}
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : data && (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
          <div className="rounded-xl border p-4">
            <p className="text-xs text-muted-foreground">Current Stock</p>
            <p className={`font-mono text-2xl font-bold ${data.currentStock <= 0 ? "text-destructive" : ""}`}>
              {data.currentStock}
            </p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs text-muted-foreground">Inventory Value</p>
            <p className="font-mono text-2xl font-bold">
              {data.totalValue > 0 ? `Rs.${data.totalValue.toLocaleString()}` : "\u2014"}
            </p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs text-muted-foreground">Active Batches</p>
            <p className="font-mono text-2xl font-bold">{data.batches.length}</p>
          </div>
        </div>
      )}

      {!isLoading && data && data.batches.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="font-heading text-lg font-semibold">Batches</h2>
          <div className="rounded-xl border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Buying Price</TableHead>
                  <TableHead>Initial Qty</TableHead>
                  <TableHead>Remaining Qty</TableHead>
                  <TableHead className="hidden sm:table-cell">Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.batches.map((b) => (
                  <TableRow key={b._id}>
                    <TableCell className="font-mono">Rs.{b.buyingPrice.toLocaleString()}</TableCell>
                    <TableCell className="font-mono">{b.initialQty}</TableCell>
                    <TableCell className="font-mono">{b.remainingQty}</TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground">
                      {new Date(b.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {!isLoading && data && (
        <div className="flex flex-col gap-3">
          <h2 className="font-heading text-lg font-semibold">Movements</h2>
          {pagedMovements.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
              <IconPackage className="mb-3 size-10 text-muted-foreground/50" />
              <p className="text-sm font-medium text-muted-foreground">No movements for this product</p>
            </div>
          ) : (
            <>
              <div className="rounded-xl border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="hidden sm:table-cell">Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead className="hidden sm:table-cell">Buy Price</TableHead>
                      <TableHead className="hidden sm:table-cell">Sale Price</TableHead>
                      <TableHead className="hidden md:table-cell">Reason</TableHead>
                      <TableHead className="hidden md:table-cell">To / Ref</TableHead>
                      <TableHead className="hidden lg:table-cell">By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagedMovements.map((m) => (
                      <TableRow key={m._id}>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                          {new Date(m.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </TableCell>
                        <TableCell>
                          <Badge variant={TYPE_VARIANT[m.type]}>
                            {TYPE_LABELS[m.type]}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono">{m.quantity}</TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                          {m.buyingPrice != null ? `Rs.${m.buyingPrice.toLocaleString()}` : "\u2014"}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                          {m.salePrice != null ? `Rs.${m.salePrice.toLocaleString()}` : "\u2014"}
                        </TableCell>
                        <TableCell className="hidden md:table-cell max-w-[200px] truncate text-muted-foreground">
                          {m.reason}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">
                          {m.toOwner ? m.toOwner.name : m.reference ?? "\u2014"}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-muted-foreground">{m.createdBy.name}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {totalMovementPages > 1 && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Page {movementPage} of {totalMovementPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={movementPage <= 1}
                      onClick={() => setMovementPage((p) => p - 1)}
                    >
                      <IconChevronLeft data-icon="inline-start" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={movementPage >= totalMovementPages}
                      onClick={() => setMovementPage((p) => p + 1)}
                    >
                      Next
                      <IconChevronRight data-icon="inline-end" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
