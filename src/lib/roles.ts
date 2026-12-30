export type AppRole = "ADMIN" | "OWNER" | "STAFF"

export function isStaff(role?: string | null): role is "STAFF" {
  return role === "STAFF"
}

export function canAccessPath(role: string | null | undefined, pathname: string): boolean {
  if (role !== "STAFF") return true

  if (pathname === "/pos") return true
  if (pathname === "/customers") return true
  if (pathname === "/products") return true
  if (pathname === "/invoices") return true
  if (pathname.startsWith("/invoices/")) return true

  return false
}

export function defaultRouteForRole(role?: string | null): "/dashboard" | "/pos" {
  return role === "STAFF" ? "/pos" : "/dashboard"
}
