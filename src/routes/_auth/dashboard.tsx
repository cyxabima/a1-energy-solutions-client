import { useState, useEffect } from "react"
import { createFileRoute } from "@tanstack/react-router"
import {
  IconAlertTriangle,
  IconLayoutDashboard,
  IconRefresh,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/store/auth"
import { getUsers } from "@/services/user"
import type { User } from "@/services/user"
import { useDashboardStats } from "@/hooks/use-dashboard-stats"
import { KpiCard } from "@/components/dashboard/kpi-card"
import { MovementTrendsChart } from "@/components/dashboard/movement-trends-chart"
import { MonthlyTrendsChart } from "@/components/dashboard/monthly-trends-chart"
import {
  RecentMovements,
  RecentMovementsFooter,
} from "@/components/dashboard/recent-movements"
import { TopProducts } from "@/components/dashboard/top-products"
import { LowStockList } from "@/components/dashboard/low-stock-list"
import { BreakdownChart } from "@/components/dashboard/breakdown-chart"
import { SalesTrendChart } from "@/components/dashboard/sales-trend-chart"
import { SalesTopProducts } from "@/components/dashboard/sales-top-products"
import { formatDailyLabel, formatMonthlyLabel, formatRs } from "@/components/dashboard/format"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export const Route = createFileRoute("/_auth/dashboard")({
  component: DashboardPage,
})

function DashboardPage() {
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === "ADMIN"
  const isOwner = currentUser?.role === "OWNER"
  const [users, setUsers] = useState<User[]>([])
  const [owner, setOwner] = useState("")
  const [refreshing, setRefreshing] = useState(false)

  const { stats, isLoading, hasError, lastUpdated, refresh } = useDashboardStats(
    owner || undefined
  )

  useEffect(() => {
    if (!isAdmin) return
    Promise.all([
      getUsers({ limit: 100, role: "OWNER" }),
      getUsers({ limit: 100, role: "ADMIN" }),
    ])
      .then(([ownerRes, adminRes]) => {
        const merged = new Map<string, User>()
        for (const u of [...ownerRes.users, ...adminRes.users]) {
          merged.set(u._id, u)
        }
        setUsers(Array.from(merged.values()))
      })
      .catch(() => {})
  }, [isAdmin])

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await refresh()
    } finally {
      setRefreshing(false)
    }
  }

  const neverLoaded = lastUpdated === null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <IconLayoutDashboard className="size-6 text-muted-foreground" />
          <h1 className="font-heading text-2xl font-bold">Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(isAdmin || isOwner) && (
            <select
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">All Owners</option>
              {isAdmin
                ? users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name}
                    </option>
                  ))
                : currentUser && (
                    <option value={currentUser._id}>{currentUser.name}</option>
                  )}
            </select>
          )}
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh"
          >
            <IconRefresh className={cn("size-4", refreshing && "animate-spin")} />
          </Button>
          <span className="text-sm text-muted-foreground">
            Updated {lastUpdated ? lastUpdated.toLocaleTimeString() : "..."}
          </span>
        </div>
      </div>

      {hasError && !neverLoaded && (
        <div className="rounded-lg border border-amber-300/50 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          Couldn't refresh dashboard data. Showing last known data.
        </div>
      )}

      {hasError && neverLoaded ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <IconAlertTriangle className="size-8 text-destructive" />
            <p className="text-sm text-muted-foreground">
              Failed to load dashboard data.
            </p>
            <Button onClick={handleRefresh} disabled={refreshing}>
              <IconRefresh
                className={cn("size-4", refreshing && "animate-spin")}
                data-icon="inline-start"
              />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {isLoading ? (
              <>
                <Skeleton className="h-[76px]" />
                <Skeleton className="h-[76px]" />
                <Skeleton className="h-[76px]" />
                <Skeleton className="h-[76px]" />
              </>
            ) : (
              <>
                <KpiCard
                  label="Total Products"
                  value={stats.overview.productCount.toLocaleString()}
                />
                <KpiCard
                  label="Units in Stock"
                  value={stats.overview.totalUnitsInStock.toLocaleString()}
                />
                <KpiCard
                  label="Stock Value"
                  value={formatRs(stats.overview.stockValue)}
                />
                <KpiCard
                  label="Low Stock Alerts"
                  value={stats.overview.lowStockCount.toLocaleString()}
                  accent="destructive"
                />
              </>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold">Sales</h2>
              {owner && (
                <span className="text-xs text-muted-foreground">
                  Company-wide · not owner-filtered
                </span>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {isLoading ? (
                <>
                  <Skeleton className="h-[76px]" />
                  <Skeleton className="h-[76px]" />
                  <Skeleton className="h-[76px]" />
                  <Skeleton className="h-[76px]" />
                </>
              ) : (
                <>
                  <KpiCard
                    label="Revenue Today"
                    value={formatRs(stats.sales.revenueToday)}
                  />
                  <KpiCard
                    label="Revenue This Month"
                    value={formatRs(stats.sales.revenueMonth)}
                  />
                  <KpiCard
                    label="Invoices This Month"
                    value={stats.sales.invoicesMonth.toLocaleString()}
                  />
                  <KpiCard
                    label="Unpaid Balance"
                    value={formatRs(stats.sales.unpaidBalance)}
                    accent={stats.sales.unpaidBalance > 0 ? "destructive" : "default"}
                  />
                </>
              )}
            </div>
            {isLoading ? (
              <>
                <div className="grid gap-4 lg:grid-cols-5">
                  <Skeleton className="h-64 lg:col-span-2" />
                  <Skeleton className="h-64 lg:col-span-3" />
                </div>
                <Skeleton className="h-72" />
              </>
            ) : (
              <>
                <div className="grid gap-4 lg:grid-cols-5">
                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle>Revenue</CardTitle>
                      <CardDescription>Last 7 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <SalesTrendChart data={stats.sales.salesTrend7d} formatter={formatDailyLabel} />
                    </CardContent>
                  </Card>
                  <Card className="lg:col-span-3">
                    <CardHeader>
                      <CardTitle>Revenue</CardTitle>
                      <CardDescription>Last 6 months</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <SalesTrendChart data={stats.sales.salesTrend6m} formatter={formatMonthlyLabel} />
                    </CardContent>
                  </Card>
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle>Top Selling Products</CardTitle>
                    <CardDescription>This month</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <SalesTopProducts products={stats.sales.topProducts} />
                  </CardContent>
                </Card>
              </>
            )}
          </div>

          {isLoading ? (
            <>
              <div className="grid gap-4 lg:grid-cols-5">
                <Skeleton className="h-80 lg:col-span-3" />
                <Skeleton className="h-80 lg:col-span-2" />
              </div>
              <div className="grid gap-4 lg:grid-cols-5">
                <Skeleton className="h-72 lg:col-span-3" />
                <Skeleton className="h-72 lg:col-span-2" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-72" />
                <Skeleton className="h-72" />
                <Skeleton className="h-72" />
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-4 lg:grid-cols-5">
                <Card className="lg:col-span-3">
                  <CardHeader>
                    <CardTitle>Stock In vs Out</CardTitle>
                    <CardDescription>
                      Last 7 days · Adjustment shown in amber
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <MovementTrendsChart data={stats.movementTrends} />
                  </CardContent>
                </Card>
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Monthly Trends</CardTitle>
                    <CardDescription>Last 6 months</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <MonthlyTrendsChart data={stats.monthlyTrends} />
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-4 lg:grid-cols-5">
                <Card className="lg:col-span-3">
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Latest stock movements</CardDescription>
                    <CardAction>
                      <RecentMovementsFooter />
                    </CardAction>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <RecentMovements movements={stats.recentMovements} />
                  </CardContent>
                </Card>
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Top Products</CardTitle>
                    <CardDescription>By stock value</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <TopProducts products={stats.topProducts} />
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle>Low Stock Alerts</CardTitle>
                    <CardDescription>At or below 5 units</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <LowStockList products={stats.lowStockProducts} />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>By Category</CardTitle>
                    <CardDescription>Stock value share</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <BreakdownChart items={stats.categoryBreakdown} />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>By Brand</CardTitle>
                    <CardDescription>Stock value share</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <BreakdownChart items={stats.brandBreakdown} />
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
