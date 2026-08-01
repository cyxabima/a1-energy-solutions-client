import { useState, useEffect, useCallback } from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"
import {
  IconList,
  IconSearch,
  IconChevronLeft,
  IconChevronRight,
  IconArrowLeft,
  IconTrash,
} from "@tabler/icons-react"
import { useAuth } from "@/store/auth"
import { getStockMovements, deleteStockMovement } from "@/services/stock"
import type { StockMovement } from "@/services/stock"
import { getProducts } from "@/services/product"
import type { Product } from "@/services/product"
import { getUsers } from "@/services/user"
import type { User } from "@/services/user"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export const Route = createFileRoute("/_auth/inventory-movements")({
  component: MovementsPage,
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

function MovementsPage() {
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === "ADMIN"

  const [movements, setMovements] = useState<StockMovement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })

  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState("")
  const [filterProduct, setFilterProduct] = useState("")
  const [filterOwner, setFilterOwner] = useState("")

  const [deleteTarget, setDeleteTarget] = useState<StockMovement | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [products, setProducts] = useState<Product[]>([])
  const [users, setUsers] = useState<User[]>([])

  useEffect(() => {
    getProducts({ limit: 200 }).then((res) => setProducts(res.products)).catch(() => {})
    if (isAdmin) {
      Promise.all([
        getUsers({ limit: 100, role: "OWNER" }),
        getUsers({ limit: 100, role: "ADMIN" }),
      ]).then(([ownerRes, adminRes]) => {
        const merged = new Map<string, User>()
        for (const u of [...ownerRes.users, ...adminRes.users]) {
          merged.set(u._id, u)
        }
        setUsers(Array.from(merged.values()))
      }).catch(() => {})
    }
  }, [isAdmin])

  const fetchData = useCallback(async (page = 1) => {
    setIsLoading(true)
    try {
      const params: Record<string, string | number> = { page, limit: 20 }
      if (search.trim()) params.search = search.trim()
      if (filterType) params.type = filterType
      if (filterProduct) params.product = filterProduct
      if (filterOwner) params.owner = filterOwner
      const data = await getStockMovements(params)
      setMovements(data.movements)
      setPagination(data.pagination)
    } catch {
      toast.error("Failed to load movements")
    } finally {
      setIsLoading(false)
    }
  }, [search, filterType, filterProduct, filterOwner])

  useEffect(() => {
    const timeout = setTimeout(() => fetchData(1), 300)
    return () => clearTimeout(timeout)
  }, [fetchData])

  async function handleDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await deleteStockMovement(deleteTarget._id)
      toast.success("Movement deleted")
      setDeleteTarget(null)
      fetchData(pagination.page)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete movement")
    } finally {
      setIsDeleting(false)
    }
  }

  const start = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const end = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" onClick={() => navigate({ to: "/inventory" })}>
            <IconArrowLeft />
          </Button>
          <IconList className="size-6 text-muted-foreground" />
          <h1 className="font-heading text-2xl font-bold">Stock Movements</h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search movements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-8"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">All Types</option>
          <option value="IN">Stock In</option>
          <option value="OUT">Stock Out</option>
          <option value="ADJUSTMENT">Adjustment</option>
          <option value="TRANSFER">Transfer</option>
        </select>
        <select
          value={filterProduct}
          onChange={(e) => setFilterProduct(e.target.value)}
          className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p._id} value={p._id}>{p.name}</option>
          ))}
        </select>
        {isAdmin && (
          <select
            value={filterOwner}
            onChange={(e) => setFilterOwner(e.target.value)}
            className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">All Owners</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>{u.name}</option>
            ))}
          </select>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : movements.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
          <IconList className="mb-3 size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium text-muted-foreground">No movements found</p>
        </div>
      ) : (
        <div className="rounded-xl border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead className="hidden sm:table-cell">Buy Price</TableHead>
                <TableHead className="hidden sm:table-cell">Sale Price</TableHead>
                <TableHead className="hidden md:table-cell">Reason</TableHead>
                <TableHead className="hidden md:table-cell">To / Ref</TableHead>
                <TableHead className="hidden lg:table-cell">By</TableHead>
                {isAdmin && <TableHead className="w-16 text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((m) => (
                <TableRow key={m._id}>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {new Date(m.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="font-medium">
                    {m.product.name}
                    <span className="ml-1 text-xs text-muted-foreground">({m.product.barcode})</span>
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
                  {isAdmin && (
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleteTarget(m)}
                      >
                        <IconTrash />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {start}–{end} of {pagination.total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => fetchData(pagination.page - 1)}
            >
              <IconChevronLeft data-icon="inline-start" />
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchData(pagination.page + 1)}
            >
              Next
              <IconChevronRight data-icon="inline-end" />
            </Button>
          </div>
        </div>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete movement?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this stock movement. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDelete}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
