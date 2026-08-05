import { get } from "@/lib/api"
import type { StockMovementType } from "@/services/stock"

export interface DashboardOverview {
  productCount: number
  totalUnitsInStock: number
  stockValue: number
  lowStockCount: number
}

export interface TrendPoint {
  date: string
  in: number
  out: number
  adjustment: number
}

export interface RecentMovement {
  _id: string
  product: {
    _id: string
    name: string
    barcode: string
  }
  quantity: number
  type: StockMovementType
  reason: string
  createdBy: {
    _id: string
    name: string
  }
  createdAt: string
}

export interface ProductMetric {
  _id: string
  name: string
  barcode: string
  currentStock: number
  totalValue: number
}

export interface BreakdownItem {
  _id: string
  name: string
  units: number
  value: number
}

export interface SalesProductMetric {
  product: {
    _id: string
    name: string
    barcode: string
  }
  quantity: number
  revenue: number
  cogs: number
  profit: number
}

export interface SalesTrendPoint {
  date: string
  revenue: number
}

export interface DashboardSales {
  revenueToday: number
  revenueMonth: number
  invoicesMonth: number
  unpaidBalance: number
  topProducts: SalesProductMetric[]
  salesTrend7d: SalesTrendPoint[]
  salesTrend6m: SalesTrendPoint[]
}

export interface DashboardStats {
  overview: DashboardOverview
  movementTrends: TrendPoint[]
  monthlyTrends: TrendPoint[]
  recentMovements: RecentMovement[]
  topProducts: ProductMetric[]
  lowStockProducts: ProductMetric[]
  categoryBreakdown: BreakdownItem[]
  brandBreakdown: BreakdownItem[]
  sales: DashboardSales
}

export interface DashboardStatsParams {
  include?: string[]
  owner?: string
}

export function getDashboardStats(params: DashboardStatsParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.include?.length) {
    searchParams.set("include", params.include.join(","))
  }
  if (params.owner) searchParams.set("owner", params.owner)
  const qs = searchParams.toString()
  return get<DashboardStats>(`/api/v1/dashboard/stats${qs ? `?${qs}` : ""}`)
}
