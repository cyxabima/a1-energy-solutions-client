import { useState, useEffect, useCallback } from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"
import { useAuth } from "@/store/auth"
import { useCategories } from "@/store/categories"
import { useBrands } from "@/store/brands"
import {
  IconPackage,
  IconPlus,
  IconSearch,
  IconChevronLeft,
  IconChevronRight,
  IconDotsVertical,
  IconBarcode,
  IconArrowDown,
  IconArrowUp,
  IconAdjustments,
  IconList,
} from "@tabler/icons-react"
import { getStockSummary } from "@/services/stock"
import type { StockSummaryItem, StockMovementType } from "@/services/stock"
import { getUsers } from "@/services/user"
import type { User } from "@/services/user"
import { StockMovementForm } from "@/components/stock-movement-form"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export const Route = createFileRoute("/_auth/inventory")({
  component: InventoryPage,
})

function InventoryPage() {
  const navigate = useNavigate()

  const [formOpen, setFormOpen] = useState(false)
  const [prefillProductId, setPrefillProductId] = useState<string | undefined>()
  const [prefillType, setPrefillType] = useState<StockMovementType | undefined>()
  const [barcodeInput, setBarcodeInput] = useState("")

  const [summary, setSummary] = useState<StockSummaryItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })

  const [search, setSearch] = useState("")
  const [filterCategory, setFilterCategory] = useState("")
  const [filterBrand, setFilterBrand] = useState("")
  const [filterOwner, setFilterOwner] = useState("")
  const [lowStockThreshold, setLowStockThreshold] = useState("")

  const { flatCategories, fetchFlat } = useCategories()
  const { brands, fetchBrands } = useBrands()
  const [users, setUsers] = useState<User[]>([])
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === "ADMIN"

  useEffect(() => {
    fetchFlat().catch(() => {})
    fetchBrands().catch(() => {})
    if (!isAdmin) return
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
  }, [isAdmin, fetchFlat, fetchBrands])

  const fetchData = useCallback(async (page = 1) => {
    setIsLoading(true)
    try {
      const params: Record<string, string | number> = { page, limit: 20 }
      if (search.trim()) params.search = search.trim()
      if (filterCategory) params.category = filterCategory
      if (filterBrand) params.brand = filterBrand
      if (filterOwner) params.owner = filterOwner
      if (lowStockThreshold !== "") params.lowStock = Number(lowStockThreshold)
      const data = await getStockSummary(params)
      setSummary(data.summary)
      setPagination(data.pagination)
    } catch {
      toast.error("Failed to load stock summary")
    } finally {
      setIsLoading(false)
    }
  }, [search, filterCategory, filterBrand, filterOwner, lowStockThreshold])

  useEffect(() => {
    const timeout = setTimeout(() => fetchData(1), 300)
    return () => clearTimeout(timeout)
  }, [fetchData])

  function handleFormClose(open: boolean) {
    setFormOpen(open)
    if (!open) {
      setPrefillProductId(undefined)
      setPrefillType(undefined)
    }
  }

  function handleRowAction(productId: string, type: StockMovementType) {
    setPrefillProductId(productId)
    setPrefillType(type)
    setFormOpen(true)
  }

  async function handleBarcodeEnter(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return
    const barcode = barcodeInput.trim()
    if (!barcode) return

    try {
      const { getProducts } = await import("@/services/product")
      const result = await getProducts({ barcode, limit: 1 })
      if (result.products.length > 0) {
        setPrefillProductId(result.products[0]._id)
        setPrefillType("IN")
        setFormOpen(true)
        setBarcodeInput("")
      } else {
        toast.error("Product not found for this barcode")
      }
    } catch {
      toast.error("Failed to search product")
    }
  }

  const start = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const end = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <IconPackage className="size-6 text-muted-foreground" />
          <h1 className="font-heading text-2xl font-bold">Inventory</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/inventory-movements" })}
          >
            <IconList data-icon="inline-start" />
            <span className="hidden sm:inline">View Movements</span>
          </Button>
          <Button onClick={() => setFormOpen(true)}>
            <IconPlus data-icon="inline-start" />
            <span className="hidden sm:inline">Add Movement</span>
          </Button>
        </div>
      </div>

      <div className="w-full sm:max-w-sm">
        <div className="relative">
          <IconBarcode className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Scan or enter barcode..."
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            onKeyDown={handleBarcodeEnter}
            className="h-9 pl-8"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-8"
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">All Categories</option>
          {flatCategories.map((c) => (
            <option key={c._id} value={c._id}>{c.path}</option>
          ))}
        </select>
        <select
          value={filterBrand}
          onChange={(e) => setFilterBrand(e.target.value)}
          className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b._id} value={b._id}>{b.name}</option>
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
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="low-stock" className="whitespace-nowrap">Low stock at</label>
          <Input
            id="low-stock"
            type="number"
            min="0"
            placeholder="0"
            value={lowStockThreshold}
            onChange={(e) => setLowStockThreshold(e.target.value)}
            className="h-9 w-20"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : summary.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
          <IconPackage className="mb-3 size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium text-muted-foreground">No products found</p>
        </div>
      ) : (
        <div className="rounded-xl border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="hidden sm:table-cell">Barcode</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead className="hidden sm:table-cell">Price</TableHead>
                <TableHead className="hidden md:table-cell">Total Value</TableHead>
                <TableHead className="hidden lg:table-cell">Owner</TableHead>
                <TableHead className="w-16 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.map((item) => {
                const ownerName = users.find((u) => u._id === item.owner)?.name ?? "\u2014"
                return (
                  <TableRow
                    key={item._id}
                    className="cursor-pointer"
                    onClick={() => navigate({ to: "/inventory-product/$productId", params: { productId: item._id } })}
                  >
                    <TableCell className="font-medium">
                      {item.name}
                      <span className="ml-1 text-xs text-muted-foreground sm:hidden">({item.barcode})</span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant="outline" className="font-mono text-xs">
                        {item.barcode}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`font-mono text-sm font-semibold ${item.currentStock <= 0 ? "text-destructive" : ""}`}>
                        {item.currentStock}
                      </span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell font-mono text-sm">
                      {item.latestBatchPrice > 0 ? `Rs.${item.latestBatchPrice.toLocaleString()}` : "\u2014"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-sm">
                      {item.totalValue > 0 ? `Rs.${item.totalValue.toLocaleString()}` : "\u2014"}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{ownerName}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={<Button variant="ghost" size="icon-sm" />}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <IconDotsVertical />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleRowAction(item._id, "IN") }}>
                            <IconArrowDown data-icon="inline-start" />
                            Stock In
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleRowAction(item._id, "OUT") }}>
                            <IconArrowUp data-icon="inline-start" />
                            Stock Out
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleRowAction(item._id, "ADJUSTMENT") }}>
                            <IconAdjustments data-icon="inline-start" />
                            Adjust
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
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

      <StockMovementForm
        open={formOpen}
        onOpenChange={handleFormClose}
        prefillProductId={prefillProductId}
        prefillType={prefillType}
        onCreated={() => fetchData(pagination.page)}
      />
    </div>
  )
}
