import { useState, useEffect, useCallback, useMemo } from "react"
import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router"
import { toast } from "sonner"
import {
  IconCashRegister,
  IconSearch,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react"
import { getStockSummary } from "@/services/stock"
import type { StockSummaryItem } from "@/services/stock"
import { getCustomers } from "@/services/customer"
import type { Customer } from "@/services/customer"
import { getInvoice, createInvoice, updateInvoice, confirmInvoice } from "@/services/invoice"
import type { Invoice, InvoiceDetail } from "@/services/invoice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { PaymentForm } from "@/components/payment-form"
import { formatMoney } from "@/lib/format"

interface PosSearch {
  invoice?: string
}

export const Route = createFileRoute("/_auth/pos")({
  validateSearch: (search: Record<string, unknown>): PosSearch => ({
    invoice: typeof search.invoice === "string" ? search.invoice : undefined,
  }),
  component: PosPage,
})

interface CartLine {
  productId: string
  name: string
  barcode: string
  stock: number
  quantity: string
  unitPrice: string
  discount: string
}

function parseNum(value: string): number {
  const n = parseFloat(value)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

function PosPage() {
  const { invoice: editInvoiceId } = useSearch({ from: "/_auth/pos" })
  const navigate = useNavigate()

  const [productQuery, setProductQuery] = useState("")
  const [products, setProducts] = useState<StockSummaryItem[]>([])
  const [isSearching, setIsSearching] = useState(false)

  const [cart, setCart] = useState<CartLine[]>([])
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [customerItems, setCustomerItems] = useState<Customer[]>([])
  const [customerInput, setCustomerInput] = useState("")
  const [hasSearchedCustomer, setHasSearchedCustomer] = useState(false)

  const [discountPct, setDiscountPct] = useState("")
  const [taxRate, setTaxRate] = useState("")
  const [reference, setReference] = useState("")

  const mode = editInvoiceId ? "edit" : "create"
  const [isDraftLoading, setIsDraftLoading] = useState(false)
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [isCompleting, setIsCompleting] = useState(false)

  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | null>(null)

  const hasSearched = productQuery.trim().length > 0

  const fetchProducts = useCallback(async (query: string) => {
    setIsSearching(true)
    try {
      const data = await getStockSummary({ search: query.trim(), limit: 50 })
      setProducts(data.summary)
    } catch {
      setProducts([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchProducts(productQuery)
    }, 300)
    return () => clearTimeout(timeout)
  }, [productQuery, fetchProducts])

  const searchCustomer = useCallback(async (query: string) => {
    setHasSearchedCustomer(query.trim().length > 0)
    if (!query.trim()) {
      setCustomerItems([])
      return
    }
    try {
      const data = await getCustomers({ search: query.trim(), limit: 20 })
      setCustomerItems(data.customers)
    } catch {
      setCustomerItems([])
    }
  }, [])

  const customerComboboxItems = useMemo(() => {
    if (!customer) return customerItems
    return customerItems.some((c) => c._id === customer._id)
      ? customerItems
      : [customer, ...customerItems]
  }, [customer, customerItems])

  useEffect(() => {
    if (!editInvoiceId) return
    let cancelled = false
    const timeout = setTimeout(() => {
      setIsDraftLoading(true)
      getInvoice(editInvoiceId)
        .then((detail) => {
          if (cancelled) return
          const lines: CartLine[] = detail.items.map((item) => ({
            productId: item.product._id,
            name: item.product.name,
            barcode: item.product.barcode,
            stock: 999999,
            quantity: String(item.quantity),
            unitPrice: String(item.unitPrice),
            discount: String(item.discount || 0),
          }))
          setCart(lines)
          setCustomer(detail.customer ?? null)
          if (detail.customer) {
            setCustomerInput(detail.customer.name)
            setCustomerItems([detail.customer])
          }
          const subtotal = detail.invoice.subtotal || 0
          const pct = subtotal > 0 ? Math.round((detail.invoice.discount / subtotal) * 100) : 0
          setDiscountPct(pct > 0 ? String(pct) : "")
          setTaxRate(detail.invoice.taxRate > 0 ? String(detail.invoice.taxRate) : "")
          setReference(detail.invoice.reference ?? "")
        })
        .catch(() => {
          toast.error("Failed to load draft invoice")
          navigate({ to: "/pos", search: {}, replace: true })
        })
        .finally(() => {
          if (!cancelled) setIsDraftLoading(false)
        })
    }, 0)
    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editInvoiceId])

  const subtotal = cart.reduce((sum, line) => {
    return sum + parseNum(line.quantity) * parseNum(line.unitPrice) - parseNum(line.discount)
  }, 0)

  const discountAmount = Math.round(subtotal * (parseNum(discountPct) / 100) * 100) / 100
  const tax = Math.round((subtotal - discountAmount) * (parseNum(taxRate) / 100) * 100) / 100
  const total = Math.round((subtotal - discountAmount + tax) * 100) / 100

  function addToCart(product: StockSummaryItem) {
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === product._id)
      if (existing) {
        return prev.map((l) =>
          l.productId === product._id
            ? { ...l, quantity: String(Math.min(parseNum(l.quantity) + 1, product.currentStock || 1)) }
            : l
        )
      }
      const suggested = product.latestSalePrice > 0 ? String(product.latestSalePrice) : ""
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          barcode: product.barcode,
          stock: product.currentStock,
          quantity: "1",
          unitPrice: suggested,
          discount: "0",
        },
      ]
    })
  }

  function updateLine(productId: string, patch: Partial<CartLine>) {
    setCart((prev) => prev.map((l) => (l.productId === productId ? { ...l, ...patch } : l)))
  }

  function removeLine(productId: string) {
    setCart((prev) => prev.filter((l) => l.productId !== productId))
  }

  function buildPayload() {
    return {
      items: cart.map((l) => ({
        product: l.productId,
        quantity: Math.floor(parseNum(l.quantity)),
        unitPrice: parseNum(l.unitPrice),
        ...(parseNum(l.discount) > 0 && { discount: parseNum(l.discount) }),
      })),
      ...(customer && { customer: customer._id }),
      ...(discountAmount > 0 && { discount: discountAmount }),
      ...(parseNum(taxRate) > 0 && { taxRate: parseNum(taxRate) }),
      ...(reference.trim() && { reference: reference.trim() }),
    }
  }

  const cartInvalid = cart.some(
    (l) =>
      parseNum(l.quantity) < 1 ||
      parseNum(l.quantity) > l.stock ||
      parseNum(l.unitPrice) < 0 ||
      parseNum(l.discount) > parseNum(l.quantity) * parseNum(l.unitPrice)
  )

  async function handleSaveDraft() {
    if (cart.length === 0 || cartInvalid) return
    setIsSavingDraft(true)
    try {
      if (editInvoiceId) {
        await updateInvoice(editInvoiceId, buildPayload())
        toast.success("Draft updated")
      } else {
        await createInvoice(buildPayload())
        toast.success("Draft saved")
      }
      resetCart()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save draft")
    } finally {
      setIsSavingDraft(false)
    }
  }

  async function handleComplete() {
    if (cart.length === 0 || cartInvalid) return
    setIsCompleting(true)
    try {
      let confirmed: InvoiceDetail
      if (editInvoiceId) {
        await updateInvoice(editInvoiceId, buildPayload())
        confirmed = await confirmInvoice(editInvoiceId)
      } else {
        const created = await createInvoice(buildPayload())
        confirmed = await confirmInvoice(created._id)
      }
      setPaymentInvoice(confirmed.invoice)
      resetCart()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to complete sale")
    } finally {
      setIsCompleting(false)
    }
  }

  function resetCart() {
    setCart([])
    setCustomer(null)
    setCustomerInput("")
    setCustomerItems([])
    setDiscountPct("")
    setTaxRate("")
    setReference("")
    navigate({ to: "/pos", search: {}, replace: true })
    fetchProducts(productQuery)
  }

  const canComplete = cart.length > 0 && !cartInvalid && !isCompleting && !isDraftLoading

  return (
    <div className="flex flex-col gap-6 lg:h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <IconCashRegister className="size-6 text-muted-foreground" />
          <h1 className="font-heading text-2xl font-bold">
            {mode === "edit" ? "Edit Sale" : "New Sale"}
          </h1>
          {mode === "edit" && (
            <Badge variant="secondary">Editing draft</Badge>
          )}
        </div>
      </div>

      {isDraftLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <div className="grid gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_400px]">
          <Card size="sm" className="lg:h-full">
            <CardHeader>
              <CardTitle>Products</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 lg:min-h-0 lg:flex-1">
              <div className="relative">
                <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search products by name or barcode..."
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  className="h-10 pl-9"
                />
              </div>
              <div className="flex max-h-[80vh] min-h-0 flex-col gap-1 overflow-y-auto pr-1 lg:flex-1">
                {isSearching ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))
                ) : products.length === 0 ? (
                  <p className="flex flex-1 items-center justify-center py-8 text-sm text-muted-foreground">
                    {hasSearched ? "No products found." : "Type to search for products."}
                  </p>
                ) : (
                  products.map((p) => (
                    <div
                      key={p._id}
                      className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {p.barcode}
                          {p.unit ? ` · ${p.unit}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          Stock:{" "}
                          <span
                            className={
                              p.currentStock === 0
                                ? "font-semibold text-destructive"
                                : "font-semibold"
                            }
                          >
                            {p.currentStock}
                          </span>
                        </span>
                        {p.latestSalePrice > 0 && (
                          <span className="text-xs text-muted-foreground">
                            Sale: {formatMoney(p.latestSalePrice)}
                          </span>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={p.currentStock <= 0}
                          onClick={() => addToCart(p)}
                        >
                          <IconPlus data-icon="inline-start" />
                          Add
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card size="sm" className="lg:h-full">
            <CardHeader>
              <CardTitle>Current Sale</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 lg:min-h-0 lg:flex-1">
              <div className="flex flex-col gap-2">
                <Label>Customer</Label>
                <Combobox
                  items={customerComboboxItems}
                  value={customer}
                  onValueChange={(c) => {
                    setCustomer(c as Customer | null)
                    if (c) {
                      setCustomerInput((c as Customer).name)
                      setCustomerItems([c as Customer])
                    }
                  }}
                  inputValue={customerInput}
                  onInputValueChange={(value, ctx) => {
                    setCustomerInput(value)
                    if (ctx.reason === "item-press") return
                    if (value.trim() === "") {
                      setCustomer(null)
                    }
                    searchCustomer(value)
                  }}
                  filter={null}
                  itemToStringLabel={(c) => c.name}
                  itemToStringValue={(c) => c._id}
                >
                  <ComboboxInput placeholder="Walk-in (optional)" className="h-10" />
                  <ComboboxContent>
                    <ComboboxEmpty>
                      {hasSearchedCustomer ? "No customers found." : "Type to search..."}
                    </ComboboxEmpty>
                    <ComboboxList>
                      {(c) => (
                        <ComboboxItem key={c._id} value={c}>
                          {c.name}
                          {c.phone ? ` · ${c.phone}` : ""}
                        </ComboboxItem>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
                {customer && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomer(null)
                      setCustomerInput("")
                    }}
                    className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <IconX className="size-3" />
                    Clear customer
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <p className="flex flex-1 items-center justify-center py-10 text-sm text-muted-foreground">
                  No items in this sale yet.
                </p>
              ) : (
                <div className="flex max-h-[80vh] min-h-0 flex-col gap-2 overflow-y-auto pr-1 lg:flex-1">
                  {cart.map((line) => {
                    const lineTotal =
                      parseNum(line.quantity) * parseNum(line.unitPrice) - parseNum(line.discount)
                    return (
                      <div key={line.productId} className="rounded-lg border p-3">
                        <div className="mb-2.5 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{line.name}</p>
                            <p className="truncate text-xs text-muted-foreground">{line.barcode}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => removeLine(line.productId)}
                          >
                            <IconTrash />
                          </Button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs">Qty</Label>
                            <Input
                              type="number"
                              min="1"
                              className="h-10"
                              value={line.quantity}
                              onChange={(e) =>
                                updateLine(line.productId, { quantity: e.target.value })
                              }
                            />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs">Unit Price</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              className="h-10"
                              value={line.unitPrice}
                              onChange={(e) =>
                                updateLine(line.productId, { unitPrice: e.target.value })
                              }
                            />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs">Line Disc.</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              className="h-10"
                              value={line.discount}
                              onChange={(e) =>
                                updateLine(line.productId, { discount: e.target.value })
                              }
                            />
                          </div>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {parseNum(line.quantity) > line.stock && (
                              <span className="font-medium text-destructive">
                                Exceeds stock ({line.stock})
                              </span>
                            )}
                          </span>
                          <span className="font-mono font-medium">{formatMoney(lineTotal)}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="pos-discount">Discount %</Label>
                  <Input
                    id="pos-discount"
                    type="number"
                    min="0"
                    step="0.01"
                    className="h-10"
                    value={discountPct}
                    onChange={(e) => setDiscountPct(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="pos-tax">Tax Rate %</Label>
                  <Input
                    id="pos-tax"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    className="h-10"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="pos-reference">Reference</Label>
                <Input
                  id="pos-reference"
                  className="h-10"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Optional reference"
                />
              </div>

              <div className="flex flex-col gap-1.5 border-t pt-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-mono">{formatMoney(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Discount ({parseNum(discountPct)}%)
                    </span>
                    <span className="font-mono">−{formatMoney(discountAmount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span className="font-mono">{formatMoney(tax)}</span>
                </div>
                <div className="flex items-center justify-between border-t pt-1.5 text-base font-semibold">
                  <span>Total</span>
                  <span className="font-mono">{formatMoney(total)}</span>
                </div>
              </div>

              {cartInvalid && (
                <p className="text-xs text-destructive">
                  Fix quantity (1–stock), unit price, or line discount errors above.
                </p>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  disabled={cart.length === 0 || cartInvalid || isSavingDraft || isDraftLoading}
                  onClick={handleSaveDraft}
                >
                  {isSavingDraft ? "Saving..." : "Save Draft"}
                </Button>
                <Button
                  className="flex-1"
                  disabled={!canComplete}
                  onClick={handleComplete}
                >
                  {isCompleting ? "Completing..." : "Complete Sale"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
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
          toast.success("Sale completed")
        }}
      />
    </div>
  )
}
