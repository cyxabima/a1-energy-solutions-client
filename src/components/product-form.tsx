import { useState, useEffect, useMemo, useRef } from "react"
import { toast } from "sonner"
import { useProducts } from "@/store/products"
import { useCategories } from "@/store/categories"
import { useBrands } from "@/store/brands"
import { useUnits } from "@/store/units"
import { useAuth } from "@/store/auth"
import type { Product } from "@/services/product"
import type { Category, CategoryAttribute } from "@/services/category"
import { getCategoryInheritedAttributes } from "@/services/category"
import { buildCategoryLabels } from "@/lib/category-label"
import { getUsers } from "@/services/user"
import type { User } from "@/services/user"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

function buildProductNamePreview(
  brandName: string,
  categoryName: string,
  attributes: CategoryAttribute[],
  values: Record<string, string>
) {
  return [brandName, categoryName, ...attributes.map((attr) => values[attr.name] ?? "")]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ")
}

interface ProductFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: "create" | "edit"
  product?: Product | null
}

function ProductFormInner({
  mode,
  product,
  onOpenChange,
}: {
  mode: "create" | "edit"
  product?: Product | null
  onOpenChange: (open: boolean) => void
}) {
  const { createProduct, updateProduct } = useProducts()
  const { flatCategories, fetchFlat: fetchCategories } = useCategories()
  const { brands, fetchBrands } = useBrands()
  const { units, fetchUnits } = useUnits()
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === "ADMIN"

  const [categoryId, setCategoryId] = useState(product?.category ?? "")
  const [brandId, setBrandId] = useState(product?.brand ?? "")
  const [unitId, setUnitId] = useState(product?.unit ?? "")
  const [ownerId, setOwnerId] = useState(product?.owner ?? "")
  const [owners, setOwners] = useState<User[]>([])
  const [attributeValues, setAttributeValues] = useState<Record<string, string>>({})
  const [categoryAttributes, setCategoryAttributes] = useState<CategoryAttribute[]>([])
  const [attrsLoading, setAttrsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fetchingRef = useRef<string | null>(null)
  const [categoryInput, setCategoryInput] = useState("")
  const [brandInput, setBrandInput] = useState("")

  useEffect(() => {
    fetchCategories().catch(() => {})
    fetchBrands().catch(() => {})
    fetchUnits().catch(() => {})
    if (isAdmin) {
      Promise.all([
        getUsers({ limit: 100, role: "OWNER" }),
        getUsers({ limit: 100, role: "ADMIN" }),
      ]).then(([ownerRes, adminRes]) => {
        const merged = new Map<string, User>()
        for (const u of [...ownerRes.users, ...adminRes.users]) {
          merged.set(u._id, u)
        }
        setOwners(Array.from(merged.values()))
      }).catch(() => {})
    }
  }, [fetchCategories, fetchBrands, fetchUnits, isAdmin])

  const categoryLabels = useMemo(() => buildCategoryLabels(flatCategories), [flatCategories])

  useEffect(() => {
    const selected = flatCategories.find((c) => c._id === categoryId)
    if (selected) setCategoryInput(categoryLabels.get(selected._id) ?? selected.name)
  }, [categoryId, flatCategories, categoryLabels])

  useEffect(() => {
    const selected = brands.find((b) => b._id === brandId)
    if (selected) setBrandInput(selected.name)
  }, [brandId, brands])

  async function loadAttributes(catId: string) {
    if (!catId) {
      setCategoryAttributes([])
      setAttributeValues({})
      return
    }
    if (fetchingRef.current === catId) return
    fetchingRef.current = catId
    setAttrsLoading(true)
    try {
      const attrs = await getCategoryInheritedAttributes(catId)
      setCategoryAttributes(attrs)
      if (mode === "edit" && product && product.category === catId) {
        const existing = new Map(product.attributes.map((a) => [a.name, a.value]))
        const values: Record<string, string> = {}
        for (const attr of attrs) {
          values[attr.name] = existing.get(attr.name) ?? ""
        }
        setAttributeValues(values)
      } else {
        const values: Record<string, string> = {}
        for (const attr of attrs) {
          values[attr.name] = ""
        }
        setAttributeValues(values)
      }
    } catch {
      toast.error("Failed to load category attributes")
    } finally {
      setAttrsLoading(false)
      fetchingRef.current = null
    }
  }

  async function handleCategoryChange(newCategoryId: string) {
    setCategoryId(newCategoryId)
    await loadAttributes(newCategoryId)
  }

  const selectedCategory = flatCategories.find((category) => category._id === categoryId) ?? null
  const selectedBrand = brands.find((brand) => brand._id === brandId) ?? null

  const filteredCategoryOptions = flatCategories.filter((category) => {
    if (!category.parentId) return false
    if (categoryId && category._id === categoryId) return true
    const q = categoryInput.trim().toLowerCase()
    if (!q) return true
    const haystack = `${category.name} ${categoryLabels.get(category._id) ?? ""}`.toLowerCase()
    return haystack.includes(q)
  })

  const filteredBrandOptions = brands.filter((brand) => {
    if (brandId && brand._id === brandId) return true
    const q = brandInput.trim().toLowerCase()
    if (!q) return true
    return brand.name.toLowerCase().includes(q)
  })

  /* eslint-disable react-hooks/exhaustive-deps -- mount-only; component is keyed */
  useEffect(() => {
    if (mode === "edit" && product?.category) {
      const catId = product.category
      ;(async () => {
        try {
          const attrs = await getCategoryInheritedAttributes(catId)
          setCategoryAttributes(attrs)
          const existing = new Map(product.attributes.map((a) => [a.name, a.value]))
          const values: Record<string, string> = {}
          for (const attr of attrs) {
            values[attr.name] = existing.get(attr.name) ?? ""
          }
          setAttributeValues(values)
        } catch {
          toast.error("Failed to load category attributes")
        }
      })()
    }
  }, [])
  /* eslint-enable react-hooks/exhaustive-deps */

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!categoryId || !brandId || !unitId) return
    if (isAdmin && !ownerId) return

    const attributes = categoryAttributes.map((attr) => ({
      name: attr.name,
      value: attributeValues[attr.name] ?? "",
    }))

    setIsSubmitting(true)
    try {
      if (mode === "edit" && product) {
        await updateProduct(product._id, {
          category: categoryId,
          brand: brandId,
          unit: unitId,
          attributes,
          ...(isAdmin && { owner: ownerId }),
        })
        toast.success("Product updated")
      } else {
        await createProduct({
          category: categoryId,
          brand: brandId,
          unit: unitId,
          attributes,
          ...(isAdmin && { owner: ownerId }),
        })
        toast.success("Product created")
      }
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setIsSubmitting(false)
    }
  }

  const allRequiredFilled = categoryAttributes
    .filter((a) => a.required)
    .every((a) => (attributeValues[a.name] ?? "").trim() !== "")

  const selectedBrandName = selectedBrand?.name ?? ""
  const selectedCategoryName = selectedCategory?.name ?? ""
  const namePreview = buildProductNamePreview(
    selectedBrandName,
    selectedCategoryName,
    categoryAttributes,
    attributeValues
  )

  const canSubmit = categoryId && brandId && unitId && allRequiredFilled && !isSubmitting && (!isAdmin || !!ownerId)

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>
          {mode === "edit" ? "Edit Product" : "Add Product"}
        </DialogTitle>
        <DialogDescription>
          {mode === "edit"
            ? "Update the product details below."
            : "Fill in the product details. Name is auto-built from Brand, Category, and Attributes. Barcode is auto."}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 py-4 max-h-[70vh] overflow-y-auto">
        <div className="flex flex-col gap-2">
          <Label htmlFor="product-category">Category *</Label>
          <Combobox
            items={filteredCategoryOptions}
            value={selectedCategory}
            inputValue={categoryInput}
            onInputValueChange={(value, ctx) => {
              if (ctx.reason === "item-press" || ctx.reason === "none") return
              setCategoryInput(value)
            }}
            onValueChange={(value) => {
              const nextCategory = value as Category | null
              if (!nextCategory) {
                setCategoryInput("")
                void handleCategoryChange("")
                return
              }
              setCategoryInput(categoryLabels.get(nextCategory._id) ?? nextCategory.name)
              void handleCategoryChange(nextCategory._id)
            }}
            filter={null}
            itemToStringLabel={(item) => categoryLabels.get((item as Category)._id) ?? (item as Category).name}
            itemToStringValue={(item) => (item as Category)._id}
          >
            <ComboboxInput id="product-category" placeholder="Search category..." showClear={!!categoryId || !!categoryInput} />
            <ComboboxContent>
              <ComboboxEmpty>No categories found.</ComboboxEmpty>
              <ComboboxList>
                {(category) => (
                  <ComboboxItem key={(category as Category)._id} value={category}>
                    <span className="truncate">{categoryLabels.get((category as Category)._id) ?? (category as Category).name}</span>
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          <p className="text-xs text-muted-foreground">Root categories are not selectable for products.</p>
        </div>

        {categoryId && (
          <div className="flex flex-col gap-3">
            <Label>Attributes *</Label>
            {attrsLoading ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            ) : (
              categoryAttributes.map((attr) => (
                <div key={attr.name} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`attr-${attr.name}`} className="text-xs">
                      {attr.name}
                    </Label>
                    {attr.required && (
                      <Badge variant="destructive" className="text-xs">
                        Required
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      {attr.type}
                    </Badge>
                  </div>
                  {attr.type === "select" ? (
                    <select
                      id={`attr-${attr.name}`}
                      value={attributeValues[attr.name] ?? ""}
                      onChange={(e) =>
                        setAttributeValues((prev) => ({ ...prev, [attr.name]: e.target.value }))
                      }
                      className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <option value="">Select {attr.name}</option>
                      {attr.possibleValues.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id={`attr-${attr.name}`}
                      type={attr.type === "number" ? "number" : "text"}
                      placeholder={`Enter ${attr.name}`}
                      value={attributeValues[attr.name] ?? ""}
                      onChange={(e) =>
                        setAttributeValues((prev) => ({ ...prev, [attr.name]: e.target.value }))
                      }
                    />
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {isAdmin && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="product-owner">Owner *</Label>
            <select
              id="product-owner"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">Select owner</option>
              {owners.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="product-brand">Brand *</Label>
          <Combobox
            items={filteredBrandOptions}
            value={selectedBrand}
            inputValue={brandInput}
            onInputValueChange={(value, ctx) => {
              if (ctx.reason === "item-press" || ctx.reason === "none") return
              setBrandInput(value)
            }}
            onValueChange={(value) => {
              const nextBrand = value as { _id: string; name: string } | null
              if (!nextBrand) {
                setBrandInput("")
                setBrandId("")
                return
              }
              setBrandInput(nextBrand.name)
              setBrandId(nextBrand._id)
            }}
            filter={null}
            itemToStringLabel={(item) => (item as { name: string }).name}
            itemToStringValue={(item) => (item as { _id: string })._id}
          >
            <ComboboxInput id="product-brand" placeholder="Search brand..." showClear={!!brandId || !!brandInput} />
            <ComboboxContent>
              <ComboboxEmpty>No brands found.</ComboboxEmpty>
              <ComboboxList>
                {(brand) => (
                  <ComboboxItem key={(brand as { _id: string })._id} value={brand}>
                    {(brand as { name: string }).name}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="product-unit">Unit *</Label>
          <select
            id="product-unit"
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Select unit</option>
            {units.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name} ({u.symbol})
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-lg border bg-muted/30 px-3 py-2">
          <p className="text-xs font-medium text-muted-foreground">Name preview</p>
          <p className="text-sm">
            {namePreview || "Select brand, category, and attributes to preview the product name."}
          </p>
        </div>

      </div>
      <DialogFooter>
        <Button type="submit" disabled={!canSubmit}>
          {isSubmitting
            ? "Saving..."
            : mode === "edit"
              ? "Save Changes"
              : "Create Product"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ProductForm({
  open,
  onOpenChange,
  mode,
  product,
}: ProductFormProps) {
  const formKey = mode === "edit" && product ? `edit-${product._id}` : "create"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open && (
          <ProductFormInner
            key={formKey}
            mode={mode}
            product={product}
            onOpenChange={onOpenChange}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
