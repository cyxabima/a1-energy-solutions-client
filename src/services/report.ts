import { get } from "@/lib/api"

export type SalesReportPeriod = "day" | "month"
export type ProductReportSort = "revenue" | "quantity" | "profit"

export interface SalesSummary {
  totalInvoices: number
  revenue: number
  tax: number
  total: number
  cogs: number
  profit: number
}

export interface SalesBreakdownItem {
  key: string
  totalInvoices: number
  revenue: number
  tax: number
  total: number
  cogs: number
  profit: number
}

export interface SalesReport {
  period: SalesReportPeriod
  from: string
  to: string
  summary: SalesSummary
  breakdown: SalesBreakdownItem[]
}

export interface ProductReportItem {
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

export type ProductReport = ProductReportItem[]

export interface CustomerReportItem {
  customer: { _id?: string; name?: string } | null
  invoiceCount: number
  revenue: number
  total: number
  balance: number
}

export type CustomerReport = CustomerReportItem[]

export interface SalesReportParams {
  period?: SalesReportPeriod
  from?: string
  to?: string
  customer?: string
  createdBy?: string
}

export interface ProductReportParams {
  from?: string
  to?: string
  sort?: ProductReportSort
  limit?: number
}

export interface CustomerReportParams {
  from?: string
  to?: string
  limit?: number
}

export function getSalesReport(params: SalesReportParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.period) searchParams.set("period", params.period)
  if (params.from) searchParams.set("from", params.from)
  if (params.to) searchParams.set("to", params.to)
  if (params.customer) searchParams.set("customer", params.customer)
  if (params.createdBy) searchParams.set("createdBy", params.createdBy)
  const qs = searchParams.toString()
  return get<SalesReport>(`/api/v1/reports/sales${qs ? `?${qs}` : ""}`)
}

export function getProductReport(params: ProductReportParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.from) searchParams.set("from", params.from)
  if (params.to) searchParams.set("to", params.to)
  if (params.sort) searchParams.set("sort", params.sort)
  if (params.limit) searchParams.set("limit", String(params.limit))
  const qs = searchParams.toString()
  return get<ProductReport>(`/api/v1/reports/products${qs ? `?${qs}` : ""}`)
}

export function getCustomerReport(params: CustomerReportParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.from) searchParams.set("from", params.from)
  if (params.to) searchParams.set("to", params.to)
  if (params.limit) searchParams.set("limit", String(params.limit))
  const qs = searchParams.toString()
  return get<CustomerReport>(`/api/v1/reports/customers${qs ? `?${qs}` : ""}`)
}
