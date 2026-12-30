import { Link, useMatches } from "@tanstack/react-router"
import { toast } from "sonner"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { useAuth } from "@/store/auth"
import { defaultRouteForRole } from "@/lib/roles"
import { useFullscreen } from "@/hooks/use-fullscreen"
import { IconMaximize, IconMinimize, IconUser } from "@tabler/icons-react"

const routeLabels: Record<string, string> = {
  dashboard: "Dashboard",
  inventory: "Inventory",
  products: "Products",
  pos: "POS",
  invoices: "Invoices",
  payments: "Payments",
  customers: "Customers",
  reports: "Reports",
  categories: "Categories",
  brands: "Brands",
  units: "Units",
  users: "Users",
  settings: "Settings",
}

export function AppHeader() {
  const matches = useMatches()
  const { user } = useAuth()
  const isFullscreen = useFullscreen()

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      toast.error("Fullscreen is not available")
    }
  }

  const breadcrumbs = matches
    .filter((match) => match.pathname !== "/")
    .map((match) => {
      const segment = match.pathname.split("/").filter(Boolean).pop() ?? ""
      const label = routeLabels[segment] ?? segment
      return { pathname: match.pathname, label }
    })
    .filter((bc, i, arr) => i === 0 || bc.pathname !== arr[i - 1].pathname)

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to={defaultRouteForRole(user?.role)} />}>
              Home
            </BreadcrumbLink>
          </BreadcrumbItem>
          {breadcrumbs.map((bc, i) => (
            <BreadcrumbItem key={bc.pathname}>
              <BreadcrumbSeparator />
              {i === breadcrumbs.length - 1 ? (
                <BreadcrumbPage>{bc.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink render={<Link to={bc.pathname} />}>
                  {bc.label}
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        >
          {isFullscreen ? <IconMinimize /> : <IconMaximize />}
        </Button>
        <ThemeToggle />
        {user?.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.name}
            className="size-8 rounded-full object-cover ring-1 ring-foreground/10"
          />
        ) : (
          <div className="flex size-8 items-center justify-center rounded-full bg-muted">
            <IconUser className="size-4 text-muted-foreground" />
          </div>
        )}
      </div>
    </header>
  )
}
