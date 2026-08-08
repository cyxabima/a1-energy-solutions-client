import { get, put } from "@/lib/api"

export interface BusinessSettings {
  businessName: string
  address: string
  phone: string
  email?: string
  vatNumber?: string
  footerNote?: string
  logoUrl?: string
  updatedBy?: string
  updatedAt?: string
}

export interface UpdateBusinessSettingsData {
  businessName: string
  address?: string
  phone?: string
  email?: string
  vatNumber?: string
  footerNote?: string
  logoUrl?: string
}

export function getBusinessSettings() {
  return get<BusinessSettings>("/api/v1/settings/business")
}

export function updateBusinessSettings(data: UpdateBusinessSettingsData) {
  return put<BusinessSettings>("/api/v1/settings/business", data)
}
