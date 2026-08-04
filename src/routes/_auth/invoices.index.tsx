import { useEffect, useState, useCallback } from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"
import { IconFileInvoice, IconSearch } from "@tabler/icons-react"
import { getInvoices } from "@/services/invoice"
import type { Invoice, InvoiceStatus } from "@/services/invoice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DataTablePagination } from "@/components/data-table-pagination"
import { formatMoney } from "@/lib/format"

export const Route = createFileRoute("/_auth/invoices/")({
  component: InvoicesPage,
})

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "CANCELLED", label: "Cancelled" },
]

const STATUS_VARIANT: Record<InvoiceStatus, "default" | "destructive" | "secondary"> = {
  DRAFT: "secondary",
  CONFIRMED: "default",
  CANCELLED: "destructive",
}

function customerName(customer: Invoice["customer"]): string {
  if (!customer) return "Walk-in"
  return typeof customer === "string" ? customer : customer.name
}

function InvoicesPage() {
  const navigate = useNavigate()

  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })
  const [isLoading, setIsLoading] = useState(true)

  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")

  const fetchData = useCallback(async (page = 1) => {
    setIsLoading(true)
    try {
      const params: { page: number; limit: number; search?: string; status?: string } = {
        page,
        limit: 20,
      }
      if (search.trim()) params.search = search.trim()
      if (status) params.status = status
      const data = await getInvoices(params)
      setInvoices(data.invoices)
      setPagination(data.pagination)
    } catch {
      toast.error("Failed to load invoices")
    } finally {
      setIsLoading(false)
    }
  }, [search, status])

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchData(1)
    }, 300)
    return () => clearTimeout(timeout)
  }, [search, status, fetchData])

  const start = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const end = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <IconFileInvoice className="size-6 text-muted-foreground" />
          <h1 className="font-heading text-2xl font-bold">Invoices</h1>
        </div>
        <Button onClick={() => navigate({ to: "/pos" })}>New Sale</Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by invoice number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-8"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
          <IconFileInvoice className="mb-3 size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium text-muted-foreground">No invoices found</p>
          <p className="text-xs text-muted-foreground/70">
            Create your first sale from the POS.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell text-right">Total</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow
                  key={invoice._id}
                  className="cursor-pointer"
                  onClick={() => navigate({ to: "/invoices/$invoiceId", params: { invoiceId: invoice._id } })}
                >
                  <TableCell className="font-mono font-medium">{invoice.invoiceNumber}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {customerName(invoice.customer)}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {new Date(invoice.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[invoice.status]}>
                      {invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-right font-mono">
                    {formatMoney(invoice.total)}
                  </TableCell>
                  <TableCell className={`text-right font-mono ${invoice.balance > 0 ? "font-semibold" : "text-muted-foreground"}`}>
                    {formatMoney(invoice.balance)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Showing {start}–{end} of {pagination.total}
          </p>
          <DataTablePagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={fetchData}
          />
        </div>
      )}
    </div>
  )
}
