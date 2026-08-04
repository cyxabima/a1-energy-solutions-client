import { useEffect, useState, useCallback } from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"
import { IconCash, IconTrash } from "@tabler/icons-react"
import { getPayments, deletePayment } from "@/services/payment"
import type { Payment, PaymentMethod } from "@/services/payment"
import { useAuth } from "@/store/auth"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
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

export const Route = createFileRoute("/_auth/payments")({
  component: PaymentsPage,
})

const METHOD_FILTERS: { value: string; label: string }[] = [
  { value: "", label: "All methods" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "TRANSFER", label: "Transfer" },
  { value: "CHEQUE", label: "Cheque" },
]

const METHOD_VARIANT: Record<PaymentMethod, "default" | "secondary" | "outline" | "destructive"> = {
  CASH: "default",
  CARD: "secondary",
  TRANSFER: "outline",
  CHEQUE: "secondary",
}

function PaymentsPage() {
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === "ADMIN"

  const [payments, setPayments] = useState<Payment[]>([])
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })
  const [isLoading, setIsLoading] = useState(true)

  const [method, setMethod] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const fetchData = useCallback(async (page = 1) => {
    setIsLoading(true)
    try {
      const params: { page: number; limit: number; method?: string } = {
        page,
        limit: 20,
      }
      if (method) params.method = method
      const data = await getPayments(params)
      setPayments(data.payments)
      setPagination(data.pagination)
    } catch {
      toast.error("Failed to load payments")
    } finally {
      setIsLoading(false)
    }
  }, [method])

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchData(1)
    }, 300)
    return () => clearTimeout(timeout)
  }, [method, fetchData])

  async function handleDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await deletePayment(deleteTarget._id)
      toast.success("Payment deleted")
      setDeleteTarget(null)
      fetchData(1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete payment")
    } finally {
      setIsDeleting(false)
    }
  }

  const start = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const end = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <IconCash className="size-6 text-muted-foreground" />
        <h1 className="font-heading text-2xl font-bold">Payments</h1>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {METHOD_FILTERS.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
          <IconCash className="mb-3 size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium text-muted-foreground">No payments found</p>
          <p className="text-xs text-muted-foreground/70">
            Payments appear here when you record them against an invoice.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Method</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="hidden md:table-cell">Reference</TableHead>
                <TableHead className="hidden lg:table-cell">By</TableHead>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead className="hidden sm:table-cell w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow
                  key={p._id}
                  className="cursor-pointer"
                  onClick={() => navigate({ to: "/invoices/$invoiceId", params: { invoiceId: p.invoice._id } })}
                >
                  <TableCell className="font-mono font-medium">
                    {p.invoice.invoiceNumber}
                  </TableCell>
                  <TableCell>
                    <Badge variant={METHOD_VARIANT[p.method]}>{p.method}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(p.amount)}</TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {p.reference || "\u2014"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground">
                    {p.createdBy.name}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {new Date(p.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex justify-end">
                      <AlertDialog
                        open={deleteTarget?._id === p._id}
                        onOpenChange={(open) => {
                          if (!open) setDeleteTarget(null)
                        }}
                      >
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setDeleteTarget(p)}
                          >
                            <IconTrash />
                          </Button>
                        )}
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete payment?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will remove the {formatMoney(p.amount)} payment from invoice{" "}
                              {p.invoice.invoiceNumber}. This action cannot be undone.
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
