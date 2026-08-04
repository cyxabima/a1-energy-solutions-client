import { get, post, del } from "@/lib/api"

export type PaymentMethod = "CASH" | "CARD" | "TRANSFER" | "CHEQUE"

export interface Payment {
  _id: string
  invoice: { _id: string; invoiceNumber: string }
  amount: number
  method: PaymentMethod
  reference?: string
  createdBy: { _id: string; name: string }
  createdAt: string
}

export interface PaymentListParams {
  page?: number
  limit?: number
  invoice?: string
  method?: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedPayments {
  payments: Payment[]
  pagination: Pagination
}

export function getPayments(params: PaymentListParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set("page", String(params.page))
  if (params.limit) searchParams.set("limit", String(params.limit))
  if (params.invoice) searchParams.set("invoice", params.invoice)
  if (params.method) searchParams.set("method", params.method)
  const qs = searchParams.toString()
  return get<PaginatedPayments>(`/api/v1/payments${qs ? `?${qs}` : ""}`)
}

export function createPayment(
  invoiceId: string,
  data: { amount: number; method: PaymentMethod; reference?: string }
) {
  return post<Payment>(`/api/v1/invoices/${invoiceId}/payments`, data)
}

export function deletePayment(id: string) {
  return del<null>(`/api/v1/payments/${id}`)
}
