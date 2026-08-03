import { get, post, patch, del } from "@/lib/api"

export interface Customer {
  _id: string
  name: string
  phone?: string
  email?: string
  address?: string
  notes?: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface CustomerListParams {
  page?: number
  limit?: number
  search?: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedCustomers {
  customers: Customer[]
  pagination: Pagination
}

export function getCustomers(params: CustomerListParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set("page", String(params.page))
  if (params.limit) searchParams.set("limit", String(params.limit))
  if (params.search) searchParams.set("search", params.search)
  const qs = searchParams.toString()
  return get<PaginatedCustomers>(`/api/v1/customers${qs ? `?${qs}` : ""}`)
}

export function getCustomer(id: string) {
  return get<Customer>(`/api/v1/customers/${id}`)
}

export function createCustomer(data: {
  name: string
  phone?: string
  email?: string
  address?: string
  notes?: string
}) {
  return post<Customer>("/api/v1/customers", data)
}

export function updateCustomer(
  id: string,
  data: {
    name?: string
    phone?: string
    email?: string
    address?: string
    notes?: string
  }
) {
  return patch<Customer>(`/api/v1/customers/${id}`, data)
}

export function deleteCustomer(id: string) {
  return del<null>(`/api/v1/customers/${id}`)
}
