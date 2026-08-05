import { get, post, patch, del } from "@/lib/api"
import type { Customer } from "@/services/customer"
import type { Product } from "@/services/product"
import type { Payment } from "@/services/payment"

export type InvoiceStatus = "DRAFT" | "CONFIRMED" | "CANCELLED"

export interface InvoiceItemInput {
  product: string
  quantity: number
  unitPrice: number
  discount?: number
}

export interface BatchConsumption {
  batchId: string
  quantity: number
  buyingPrice: number
}

export interface InvoiceItem {
  product: string
  quantity: number
  unitPrice: number
  discount: number
  total: number
  stockMovementId?: string
  batchConsumptions?: BatchConsumption[]
  costOfGoodsSold?: number
  grossProfit?: number
}

export interface Invoice {
  _id: string
  invoiceNumber: string
  customer?: string | { _id: string; name: string }
  items: InvoiceItem[]
  subtotal: number
  discount: number
  taxRate: number
  tax: number
  total: number
  paidAmount: number
  balance: number
  status: InvoiceStatus
  reference?: string
  createdBy: string
  createdAt: string
  confirmedAt?: string
  cancelledAt?: string
  cancelledBy?: string
  updatedAt?: string
}

export interface InvoiceDetailItem extends Omit<InvoiceItem, "product"> {
  product: Product
}

export interface InvoiceDetail {
  invoice: Invoice
  customer?: Customer
  createdBy: { _id: string; name: string }
  items: InvoiceDetailItem[]
  payments: Payment[]
  summary?: {
    cogs: number
    profit: number
  }
}

export interface InvoiceListParams {
  page?: number
  limit?: number
  search?: string
  status?: string
  customer?: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedInvoices {
  invoices: Invoice[]
  pagination: Pagination
}

export interface InvoiceCreateData {
  items: InvoiceItemInput[]
  customer?: string
  discount?: number
  taxRate?: number
  reference?: string
}

export function getInvoices(params: InvoiceListParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set("page", String(params.page))
  if (params.limit) searchParams.set("limit", String(params.limit))
  if (params.search) searchParams.set("search", params.search)
  if (params.status) searchParams.set("status", params.status)
  if (params.customer) searchParams.set("customer", params.customer)
  const qs = searchParams.toString()
  return get<PaginatedInvoices>(`/api/v1/invoices${qs ? `?${qs}` : ""}`)
}

export function getInvoice(id: string) {
  return get<InvoiceDetail>(`/api/v1/invoices/${id}`)
}

export function createInvoice(data: InvoiceCreateData) {
  return post<Invoice>("/api/v1/invoices", data)
}

export function updateInvoice(id: string, data: Partial<InvoiceCreateData>) {
  return patch<Invoice>(`/api/v1/invoices/${id}`, data)
}

export function confirmInvoice(id: string) {
  return post<InvoiceDetail>(`/api/v1/invoices/${id}/confirm`)
}

export function cancelInvoice(id: string) {
  return post<Invoice>(`/api/v1/invoices/${id}/cancel`)
}

export function deleteInvoice(id: string) {
  return del<null>(`/api/v1/invoices/${id}`)
}
