import { useState, useEffect, useCallback } from "react"
import {
  getDashboardStats,
  type DashboardStats,
} from "@/services/dashboard"

const EMPTY_STATS: DashboardStats = {
  overview: {
    productCount: 0,
    totalUnitsInStock: 0,
    stockValue: 0,
    lowStockCount: 0,
  },
  movementTrends: [],
  monthlyTrends: [],
  recentMovements: [],
  topProducts: [],
  lowStockProducts: [],
  categoryBreakdown: [],
  brandBreakdown: [],
  sales: {
    revenueToday: 0,
    revenueMonth: 0,
    invoicesMonth: 0,
    unpaidBalance: 0,
    topProducts: [],
    salesTrend7d: [],
    salesTrend6m: [],
  },
}

const POLL_INTERVAL = 45_000

export function useDashboardStats(owner?: string) {
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const load = useCallback(async () => {
    try {
      const data = await getDashboardStats({ owner })
      setStats(data)
      setLastUpdated(new Date())
      setHasError(false)
    } catch {
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }, [owner])

  useEffect(() => {
    const initial = setTimeout(load, 0)
    const interval = setInterval(load, POLL_INTERVAL)
    return () => {
      clearTimeout(initial)
      clearInterval(interval)
    }
  }, [load])

  return { stats, isLoading, hasError, lastUpdated, refresh: load }
}
