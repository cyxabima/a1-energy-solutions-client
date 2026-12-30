import { useState, useEffect, useCallback } from "react"
import { createPortal } from "react-dom"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"
import {
  IconArrowLeft,
  IconFileInvoice,
  IconPencil,
  IconPrinter,
  IconTrash,
  IconPlus,
} from "@tabler/icons-react"
import {
  getInvoice,
  confirmInvoice,
  cancelInvoice,
  deleteInvoice,
} from "@/services/invoice"
import type { InvoiceDetail, InvoiceStatus } from "@/services/invoice"
import { deletePayment } from "@/services/payment"
import type { PaymentMethod } from "@/services/payment"
import { getBusinessSettings } from "@/services/settings"
import type { BusinessSettings } from "@/services/settings"
import { InvoicePrint } from "@/components/invoice-print"
import type { PrintPaper } from "@/components/invoice-print"
import { InvoicePreviewDialog } from "@/components/invoice-preview-dialog"
import { useAuth } from "@/store/auth"
import { isStaff } from "@/lib/roles"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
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
import { PaymentForm } from "@/components/payment-form"
import { formatMoney } from "@/lib/format"

export const Route = createFileRoute("/_auth/invoices/$invoiceId")({
  component: InvoiceDetailPage,
})

const STATUS_VARIANT: Record<InvoiceStatus, "default" | "destructive" | "secondary"> = {
  DRAFT: "secondary",
  CONFIRMED: "default",
  CANCELLED: "destructive",
}

const PAYMENT_METHOD_VARIANT: Record<PaymentMethod, "default" | "secondary" | "outline" | "destructive"> = {
  CASH: "default",
  CARD: "secondary",
  TRANSFER: "outline",
  CHEQUE: "secondary",
}

function formatDate(value?: string): string {
  if (!value) return "\u2014"
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function formatDateTime(value?: string): string {
  if (!value) return "\u2014"
  return new Date(value).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function InvoiceDetailPage() {
  const navigate = useNavigate()
  const { invoiceId } = Route.useParams()
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === "ADMIN"

  const [data, setData] = useState<InvoiceDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isPending, setIsPending] = useState(false)

  const [cancelTarget, setCancelTarget] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [paymentInvoice, setPaymentInvoice] = useState<{
    _id: string
    invoiceNumber: string
    balance: number
  } | null>(null)
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [paper, setPaper] = useState<PrintPaper>("a4")
  const [printOpen, setPrintOpen] = useState(false)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await getInvoice(invoiceId)
      setData(res)
    } catch {
      toast.error("Failed to load invoice")
    } finally {
      setIsLoading(false)
    }
  }, [invoiceId])

  useEffect(() => {
    const timeout = setTimeout(() => fetchData(), 0)
    return () => clearTimeout(timeout)
  }, [fetchData])

  useEffect(() => {
    let cancelled = false
    const timeout = setTimeout(async () => {
      try {
        const s = await getBusinessSettings()
        if (!cancelled) setSettings(s)
      } catch {
        // letterhead is optional; fall back to a plain invoice
      }
    }, 0)
    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [])

  const invoice = data?.invoice
  const customer = data?.customer

  async function handleConfirm() {
    if (!invoiceId) return
    setIsPending(true)
    try {
      const confirmed = await confirmInvoice(invoiceId)
      setData(confirmed)
      toast.success("Invoice confirmed")
      if (confirmed.invoice.balance > 0) {
        setPaymentInvoice({
          _id: confirmed.invoice._id,
          invoiceNumber: confirmed.invoice.invoiceNumber,
          balance: confirmed.invoice.balance,
        })
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to confirm invoice")
    } finally {
      setIsPending(false)
    }
  }

  async function handleCancel() {
    if (!invoiceId) return
    setIsPending(true)
    try {
      await cancelInvoice(invoiceId)
      toast.success("Invoice cancelled")
      setCancelTarget(false)
      fetchData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel invoice")
    } finally {
      setIsPending(false)
    }
  }

  async function handleDelete() {
    if (!invoiceId) return
    setIsDeleting(true)
    try {
      await deleteInvoice(invoiceId)
      toast.success("Invoice deleted")
      navigate({ to: "/invoices" })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete invoice")
      setDeleteTarget(false)
    } finally {
      setIsDeleting(false)
    }
  }

  async function handleDeletePayment(paymentId: string) {
    try {
      await deletePayment(paymentId)
      toast.success("Payment deleted")
      fetchData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete payment")
    }
  }

  const canEdit = invoice?.status === "DRAFT"
  const canConfirm = invoice?.status === "DRAFT"
  const canCancel =
    !isStaff(currentUser?.role) &&
    (invoice?.status === "DRAFT" || invoice?.status === "CONFIRMED")
  const canDelete = invoice?.status === "DRAFT" && isAdmin
  const canAddPayment =
    invoice?.status === "CONFIRMED" && (invoice?.balance ?? 0) > 0

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" onClick={() => navigate({ to: "/invoices" })}>
          <IconArrowLeft />
        </Button>
        {isLoading ? (
          <Skeleton className="h-8 w-48" />
        ) : invoice ? (
          <>
            <IconFileInvoice className="size-6 text-muted-foreground" />
            <h1 className="font-heading text-2xl font-bold">
              Invoice {invoice.invoiceNumber}
            </h1>
            <Badge variant={STATUS_VARIANT[invoice.status]}>
              {invoice.status}
            </Badge>
          </>
        ) : (
          <p className="text-muted-foreground">Invoice not found</p>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : !invoice ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
          <IconFileInvoice className="mb-3 size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium text-muted-foreground">Invoice not found</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">Customer</p>
              <p className="mt-1 text-sm font-medium">{customer?.name ?? "Walk-in"}</p>
              {customer?.phone && (
                <p className="text-xs text-muted-foreground">{customer.phone}</p>
              )}
            </div>
            <div className="rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">Created</p>
              <p className="mt-1 text-sm font-medium">{formatDateTime(invoice.createdAt)}</p>
              <p className="text-xs text-muted-foreground">by {data.createdBy.name}</p>
            </div>
            <div className="rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">Confirmed / Cancelled</p>
              <p className="mt-1 text-sm font-medium">
                {invoice.confirmedAt ? formatDateTime(invoice.confirmedAt) : formatDateTime(invoice.cancelledAt)}
              </p>
            </div>
            <div className="rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">Reference</p>
              <p className="mt-1 truncate text-sm font-medium">{invoice.reference || "\u2014"}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="font-heading text-lg font-semibold">Items</h2>
            <div className="rounded-xl border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="hidden sm:table-cell">Barcode</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="hidden sm:table-cell text-right">Line Disc.</TableHead>
                    <TableHead className="text-right">Line Total</TableHead>
                    <TableHead className="hidden md:table-cell text-right">COGS</TableHead>
                    <TableHead className="hidden md:table-cell text-right">Gross Profit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((item, index) => (
                    <TableRow key={`${item.product._id}-${index}`}>
                      <TableCell className="font-medium">{item.product.name}</TableCell>
                      <TableCell className="hidden sm:table-cell font-mono text-muted-foreground">
                        {item.product.barcode}
                      </TableCell>
                      <TableCell className="text-right font-mono">{item.quantity}</TableCell>
                      <TableCell className="text-right font-mono">{formatMoney(item.unitPrice)}</TableCell>
                      <TableCell className="hidden sm:table-cell text-right font-mono text-muted-foreground">
                        {item.discount > 0 ? `\u2212${formatMoney(item.discount)}` : "\u2014"}
                      </TableCell>
                      <TableCell className="text-right font-mono">{formatMoney(item.total)}</TableCell>
                      <TableCell className="hidden md:table-cell text-right font-mono text-muted-foreground">
                        {item.costOfGoodsSold != null ? formatMoney(item.costOfGoodsSold) : "\u2014"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-right font-mono">
                        {item.grossProfit != null ? formatMoney(item.grossProfit) : "\u2014"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border p-4">
              <div className="flex flex-col gap-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-mono">{formatMoney(invoice.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="font-mono">{invoice.discount > 0 ? `\u2212${formatMoney(invoice.discount)}` : formatMoney(0)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Tax ({invoice.taxRate}%)</span>
                  <span className="font-mono">{formatMoney(invoice.tax)}</span>
                </div>
                <div className="flex items-center justify-between border-t pt-1.5 text-base font-semibold">
                  <span>Total</span>
                  <span className="font-mono">{formatMoney(invoice.total)}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Paid</span>
                  <span className="font-mono">{"\u2212"}{formatMoney(invoice.paidAmount)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={invoice.balance > 0 ? "font-semibold" : "text-muted-foreground"}>Balance</span>
                  <span className={`font-mono ${invoice.balance > 0 ? "font-semibold" : ""}`}>
                    {formatMoney(invoice.balance)}
                  </span>
                </div>
                {data.summary && (
                  <>
                    <div className="flex items-center justify-between border-t pt-1.5 text-muted-foreground">
                      <span>COGS</span>
                      <span className="font-mono">{formatMoney(data.summary.cogs)}</span>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Profit</span>
                      <span className="font-mono">{formatMoney(data.summary.profit)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-semibold">Payments</h2>
                {canAddPayment && (
                  <Button
                    size="sm"
                    onClick={() =>
                      setPaymentInvoice({
                        _id: invoice._id,
                        invoiceNumber: invoice.invoiceNumber,
                        balance: invoice.balance,
                      })
                    }
                  >
                    <IconPlus data-icon="inline-start" />
                    Add Payment
                  </Button>
                )}
              </div>
              {data.payments.length === 0 ? (
                <p className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
                  No payments recorded.
                </p>
              ) : (
                <div className="rounded-xl border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="hidden sm:table-cell">Date</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="hidden md:table-cell">Reference</TableHead>
                        <TableHead className="hidden lg:table-cell">By</TableHead>
                        <TableHead className="hidden sm:table-cell w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.payments.map((p) => (
                        <TableRow key={p._id}>
                          <TableCell className="hidden sm:table-cell text-muted-foreground">
                            {formatDate(p.createdAt)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={PAYMENT_METHOD_VARIANT[p.method]}>{p.method}</Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono">{formatMoney(p.amount)}</TableCell>
                          <TableCell className="hidden md:table-cell text-muted-foreground">
                            {p.reference || "\u2014"}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-muted-foreground">
                            {p.createdBy.name}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            {isAdmin && (
                              <div className="flex justify-end">
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => handleDeletePayment(p._id)}
                                >
                                  <IconTrash />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {canEdit && (
              <Button
                variant="outline"
                onClick={() => navigate({ to: "/pos", search: { invoice: invoice._id } })}
              >
                <IconPencil data-icon="inline-start" />
                Edit
              </Button>
            )}
            {canConfirm && (
              <Button onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Confirming..." : "Confirm Invoice"}
              </Button>
            )}
            {canAddPayment && (
              <Button
                variant="outline"
                onClick={() =>
                  setPaymentInvoice({
                    _id: invoice._id,
                    invoiceNumber: invoice.invoiceNumber,
                    balance: invoice.balance,
                  })
                }
              >
                Record Payment
              </Button>
            )}
            {canCancel && (
              <AlertDialog open={cancelTarget} onOpenChange={setCancelTarget}>
                <Button variant="ghost" onClick={() => setCancelTarget(true)} disabled={isPending}>
                  Cancel Invoice
                </Button>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel this invoice?</AlertDialogTitle>
                    <AlertDialogDescription>
                      {invoice.status === "CONFIRMED"
                        ? "Cancelling will restore the sold stock to inventory. Any payments recorded will be blocked by the system."
                        : "Cancelling a draft discards it. This action cannot be undone."}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>Keep Invoice</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      disabled={isPending}
                      onClick={handleCancel}
                    >
                      {isPending ? "Cancelling..." : "Cancel Invoice"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {canDelete && (
              <AlertDialog open={deleteTarget} onOpenChange={setDeleteTarget}>
                <Button variant="destructive" onClick={() => setDeleteTarget(true)}>
                  <IconTrash data-icon="inline-start" />
                  Delete
                </Button>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this draft invoice?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete invoice {invoice.invoiceNumber}.
                      This action cannot be undone.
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
            )}
            {invoice && (
              <div className="ml-auto flex items-center gap-2">
                <select
                  value={paper}
                  onChange={(e) => setPaper(e.target.value as PrintPaper)}
                  aria-label="Paper size"
                  className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="a4">A4</option>
                  <option value="80mm">80mm</option>
                </select>
                <Button variant="outline" onClick={() => setPrintOpen(true)}>
                  <IconPrinter data-icon="inline-start" />
                  Print
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      <PaymentForm
        open={!!paymentInvoice}
        onOpenChange={(open) => {
          if (!open) setPaymentInvoice(null)
        }}
        invoiceId={paymentInvoice?._id ?? ""}
        invoiceNumber={paymentInvoice?.invoiceNumber ?? ""}
        balance={paymentInvoice?.balance ?? 0}
        onCreated={() => {
          setPaymentInvoice(null)
          fetchData()
        }}
      />

      {data &&
        createPortal(
          <div
            className={`hidden print:block print-target ${paper === "80mm" ? "print-sheet--80" : ""}`}
          >
            <InvoicePrint data={data} settings={settings} paper={paper} />
          </div>,
          document.body
        )}

      <InvoicePreviewDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        data={data}
        settings={settings}
        paper={paper}
        onPaperChange={setPaper}
      />
    </div>
  )
}
