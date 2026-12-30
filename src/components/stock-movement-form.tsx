import { useState, useMemo, useTransition } from "react"
import { toast } from "sonner"
import { createStockMovement } from "@/services/stock"
import type { StockMovementType } from "@/services/stock"
import { getProducts, getProduct } from "@/services/product"
import type { Product } from "@/services/product"
import { getUsers } from "@/services/user"
import type { User } from "@/services/user"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

interface StockMovementFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: () => void
  prefillProductId?: string
  prefillType?: StockMovementType
}

const MOVEMENT_TYPES: { value: StockMovementType; label: string }[] = [
  { value: "IN", label: "Stock In" },
  { value: "OUT", label: "Stock Out" },
  { value: "ADJUSTMENT", label: "Adjustment" },
  { value: "TRANSFER", label: "Transfer" },
]

export function StockMovementForm({
  open,
  onOpenChange,
  onCreated,
  prefillProductId,
  prefillType,
}: StockMovementFormProps) {
  const [type, setType] = useState<StockMovementType>("IN")
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [productItems, setProductItems] = useState<Product[]>([])
  const [productInputValue, setProductInputValue] = useState("")
  const [hasSearchedProduct, setHasSearchedProduct] = useState(false)
  const [selectedToOwner, setSelectedToOwner] = useState<User | null>(null)
  const [toOwnerItems, setToOwnerItems] = useState<User[]>([])
  const [toOwnerInputValue, setToOwnerInputValue] = useState("")
  const [hasSearchedToOwner, setHasSearchedToOwner] = useState(false)
  const [quantity, setQuantity] = useState("")
  const [buyingPrice, setBuyingPrice] = useState("")
  const [salePrice, setSalePrice] = useState("")
  const [reason, setReason] = useState("")
  const [reference, setReference] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [isPending, startTransition] = useTransition()
  const [isToOwnerPending, startToOwnerTransition] = useTransition()

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setType(prefillType ?? "IN")
      setSelectedToOwner(null)
      setToOwnerItems([])
      setToOwnerInputValue("")
      setHasSearchedToOwner(false)
      setQuantity("")
      setBuyingPrice("")
      setSalePrice("")
      setReason("")
      setReference("")
      setIsSubmitting(false)

      if (prefillProductId) {
        getProduct(prefillProductId)
          .then((p) => {
            setSelectedProduct(p)
            setProductItems([p])
            setProductInputValue(`${p.name} (${p.barcode})`)
          })
          .catch(() => {})
      } else {
        setSelectedProduct(null)
        setProductItems([])
        setProductInputValue("")
        setHasSearchedProduct(false)
      }
    }
    onOpenChange(nextOpen)
  }

  function handleProductSearch(query: string) {
    setHasSearchedProduct(query.trim().length > 0)
    if (!query.trim()) {
      setProductItems([])
      return
    }
    startTransition(async () => {
      try {
        const results = await getProducts({ search: query, limit: 20 })
        setProductItems(results.products)
      } catch {
        // ignore
      }
    })
  }

  function handleToOwnerSearch(query: string) {
    setHasSearchedToOwner(query.trim().length > 0)
    if (!query.trim()) {
      setToOwnerItems([])
      return
    }
    startToOwnerTransition(async () => {
      try {
        const results = await getUsers({ search: query, limit: 20 })
        setToOwnerItems(results.users)
      } catch {
        // ignore
      }
    })
  }

  const productComboboxItems = useMemo(() => {
    if (!selectedProduct || productItems.some((p) => p._id === selectedProduct._id)) {
      return productItems
    }
    return [selectedProduct, ...productItems]
  }, [productItems, selectedProduct])

  const toOwnerComboboxItems = useMemo(() => {
    if (!selectedToOwner || toOwnerItems.some((u) => u._id === selectedToOwner._id)) {
      return toOwnerItems
    }
    return [selectedToOwner, ...toOwnerItems]
  }, [toOwnerItems, selectedToOwner])

  const qty = Number(quantity) || 0
  const showBuyingPrice = type === "IN" || (type === "ADJUSTMENT" && qty > 0)
  const showSalePrice =
    type === "IN" || type === "OUT" || (type === "ADJUSTMENT" && qty > 0)
  const showToOwner = type === "TRANSFER"

  const canSubmit =
    !!selectedProduct &&
    quantity &&
    qty > 0 &&
    reason.trim().length >= 1 &&
    reason.trim().length <= 500 &&
    (!showBuyingPrice || !!buyingPrice) &&
    (!showSalePrice || !!salePrice) &&
    (!showToOwner || !!selectedToOwner) &&
    !isSubmitting

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit || !selectedProduct) return

    setIsSubmitting(true)
    try {
      await createStockMovement({
        product: selectedProduct._id,
        type,
        quantity: qty,
        reason: reason.trim(),
        ...(reference.trim() && { reference: reference.trim() }),
        ...(showBuyingPrice && { buyingPrice: Number(buyingPrice) }),
        ...(showSalePrice && { salePrice: Number(salePrice) }),
        ...(showToOwner && selectedToOwner && { toOwner: selectedToOwner._id }),
      })
      toast.success("Stock movement recorded")
      onOpenChange(false)
      onCreated?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record movement")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <SheetHeader>
            <SheetTitle>
              {prefillProductId ? "Record Stock Movement" : "Add Stock Movement"}
            </SheetTitle>
            <SheetDescription>
              Record a stock in, out, adjustment, or transfer.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4 py-4 min-h-0 overflow-y-auto overflow-x-hidden">
            <div className="flex flex-col gap-2">
              <Label htmlFor="stock-type">Movement Type *</Label>
              <select
                id="stock-type"
                value={type}
                onChange={(e) => setType(e.target.value as StockMovementType)}
                className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {MOVEMENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Product *</Label>
              <Combobox
                items={productComboboxItems}
                value={selectedProduct}
                onValueChange={(p) => setSelectedProduct(p as Product | null)}
                inputValue={productInputValue}
                onInputValueChange={(value, ctx) => {
                  setProductInputValue(value)
                  if (ctx.reason === "item-press") return
                  handleProductSearch(value)
                }}
                filter={null}
                itemToStringLabel={(p) => `${p.name} (${p.barcode})`}
                itemToStringValue={(p) => p._id}
                disabled={!!prefillProductId}
              >
                <ComboboxInput placeholder="Search products by name or barcode..." />
                <ComboboxContent>
                  <ComboboxEmpty>
                    {isPending
                      ? "Searching..."
                      : hasSearchedProduct
                        ? "No results found."
                        : "Type to search..."}
                  </ComboboxEmpty>
                  <ComboboxList>
                    {(product) => (
                      <ComboboxItem key={product._id} value={product}>
                        {product.name} ({product.barcode})
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="stock-qty">Quantity *</Label>
              <Input
                id="stock-qty"
                type="number"
                min="1"
                placeholder="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>

            {showBuyingPrice && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="stock-buy-price">Buying Price *</Label>
                <Input
                  id="stock-buy-price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={buyingPrice}
                  onChange={(e) => setBuyingPrice(e.target.value)}
                />
              </div>
            )}

            {showSalePrice && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="stock-sale-price">Sale Price *</Label>
                <Input
                  id="stock-sale-price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                />
              </div>
            )}

            {showToOwner && (
              <div className="flex flex-col gap-2">
                <Label>Transfer To Owner *</Label>
                <Combobox
                  items={toOwnerComboboxItems}
                  value={selectedToOwner}
                  onValueChange={(u) => setSelectedToOwner(u as User | null)}
                  inputValue={toOwnerInputValue}
                  onInputValueChange={(value, ctx) => {
                    setToOwnerInputValue(value)
                    if (ctx.reason === "item-press") return
                    handleToOwnerSearch(value)
                  }}
                  filter={null}
                  itemToStringLabel={(u) => `${u.name} (${u.email})`}
                  itemToStringValue={(u) => u._id}
                >
                  <ComboboxInput placeholder="Search owner by name or email..." />
                  <ComboboxContent>
                    <ComboboxEmpty>
                      {isToOwnerPending
                        ? "Searching..."
                        : hasSearchedToOwner
                          ? "No results found."
                          : "Type to search..."}
                    </ComboboxEmpty>
                    <ComboboxList>
                      {(user) => (
                        <ComboboxItem key={user._id} value={user}>
                          {user.name} ({user.email})
                        </ComboboxItem>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="stock-reason">Reason *</Label>
              <Textarea
                id="stock-reason"
                placeholder="Required reason for this movement (1-500 chars)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                rows={3}
                className="min-h-0 resize-y w-full"
              />
              <p className="text-xs text-muted-foreground">{reason.length}/500</p>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="stock-reference">Reference</Label>
              <Input
                id="stock-reference"
                placeholder="Optional reference (max 100 chars)"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                maxLength={100}
              />
            </div>
          </div>
          <SheetFooter>
            <Button type="submit" disabled={!canSubmit}>
              {isSubmitting ? "Saving..." : "Record Movement"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
