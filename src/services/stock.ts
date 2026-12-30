import { get, post, del } from "@/lib/api"

export type StockMovementType = "IN" | "OUT" | "ADJUSTMENT" | "TRANSFER"

export interface StockMovementProduct {
  _id: string
  name: string
  barcode: string
}

export interface StockMovementUser {
  _id: string
  name: string
}

export interface BatchConsumution {
  batchId: string
  quantity: number
  buyingPrice: number
}

export interface StockBatch {
  _id: string
  product: string
  buyingPrice: number
  initialQty: number
  remainingQty: number
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface StockMovement {
  _id: string
  product: StockMovementProduct
  type: StockMovementType
  quantity: number
  buyingPrice?: number
  salePrice?: number
  toOwner?: StockMovementUser
  reason: string
  reference?: string
  createdBatchId?: string
  batchConsumutions?: BatchConsumution[]
  createdBy: StockMovementUser
  createdAt: string
  updatedAt: string
}

export interface StockMovementListParams {
  page?: number
  limit?: number
  search?: string
  product?: string
  type?: string
  owner?: string
}

export interface StockSummaryItem {
  _id: string
  name: string
  barcode: string
  category: string
  brand: string
  unit: string
  owner: string
  currentStock: number
  totalValue: number
  latestBatchPrice: number
  latestSalePrice: number
}

export interface StockSummaryParams {
  page?: number
  limit?: number
  search?: string
  category?: string
  brand?: string
  owner?: string
  lowStock?: number
}

export interface StockProductDetail {
  product: {
    _id: string
    name: string
    barcode: string
  }
  currentStock: number
  totalValue: number
  batches: StockBatch[]
  movements: StockMovement[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedMovements {
  movements: StockMovement[]
  pagination: Pagination
}

export interface PaginatedSummary {
  summary: StockSummaryItem[]
  pagination: Pagination
}

export function createStockMovement(data: {
  product: string
  type: StockMovementType
  quantity: number
  buyingPrice?: number
  salePrice?: number
  toOwner?: string
  reason: string
  reference?: string
}) {
  return post<StockMovement | StockMovement[]>("/api/v1/stocks", data)
}

export function getStockMovements(params: StockMovementListParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set("page", String(params.page))
  if (params.limit) searchParams.set("limit", String(params.limit))
  if (params.search) searchParams.set("search", params.search)
  if (params.product) searchParams.set("product", params.product)
  if (params.type) searchParams.set("type", params.type)
  if (params.owner) searchParams.set("owner", params.owner)
  const qs = searchParams.toString()
  return get<PaginatedMovements>(`/api/v1/stocks${qs ? `?${qs}` : ""}`)
}

export function getStockSummary(params: StockSummaryParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set("page", String(params.page))
  if (params.limit) searchParams.set("limit", String(params.limit))
  if (params.search) searchParams.set("search", params.search)
  if (params.category) searchParams.set("category", params.category)
  if (params.brand) searchParams.set("brand", params.brand)
  if (params.owner) searchParams.set("owner", params.owner)
  if (params.lowStock != null && params.lowStock >= 0) searchParams.set("lowStock", String(params.lowStock))
  const qs = searchParams.toString()
  return get<PaginatedSummary>(`/api/v1/stocks/summary${qs ? `?${qs}` : ""}`)
}

export interface StockProductDetailParams {
  page?: number
  limit?: number
}

export function getProductStock(
  productId: string,
  params: StockProductDetailParams = {}
) {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set("page", String(params.page))
  if (params.limit) searchParams.set("limit", String(params.limit))
  const qs = searchParams.toString()
  return get<StockProductDetail>(
    `/api/v1/stocks/product/${productId}${qs ? `?${qs}` : ""}`
  )
}

export function deleteStockMovement(id: string) {
  return del<null>(`/api/v1/stocks/${id}`)
}
