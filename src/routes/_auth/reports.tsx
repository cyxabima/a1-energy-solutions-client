import { useState, useEffect, useCallback, useMemo } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "sonner"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { IconReportAnalytics, IconChartBar, IconPackage, IconUsersGroup } from "@tabler/icons-react"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  getSalesReport,
  getProductReport,
  getCustomerReport,
  type SalesReport,
  type SalesBreakdownItem,
  type SalesReportPeriod,
  type ProductReport,
  type ProductReportItem,
  type ProductReportSort,
  type CustomerReport,
  type CustomerReportItem,
} from "@/services/report"
import { getCustomers } from "@/services/customer"
import type { Customer } from "@/services/customer"
import { getUsers } from "@/services/user"
import type { User } from "@/services/user"
import { useAuth } from "@/store/auth"
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox"
import { KpiCard } from "@/components/dashboard/kpi-card"
import { formatDailyLabel, formatMonthlyLabel } from "@/components/dashboard/format"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatMoney } from "@/lib/format"

export const Route = createFileRoute("/_auth/reports")({
  component: ReportsPage,
})

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

const PERIOD_OPTIONS: { value: SalesReportPeriod; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "month", label: "Monthly" },
]

const SORT_OPTIONS: { value: ProductReportSort; label: string }[] = [
  { value: "revenue", label: "Revenue" },
  { value: "quantity", label: "Quantity" },
  { value: "profit", label: "Profit" },
]

const LIMIT_OPTIONS = [10, 25, 50, 100]

function ReportsPage() {
  const today = useMemo(() => new Date(), [])
  const [from, setFrom] = useState(() =>
    toIsoDate(new Date(today.getTime() - 30 * 86400000))
  )
  const [to, setTo] = useState(() => toIsoDate(today))
  const [activeTab, setActiveTab] = useState("sales")

  const dateInputClass =
    "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <IconReportAnalytics className="size-6 text-muted-foreground" />
        <h1 className="font-heading text-2xl font-bold">Reports</h1>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>From</Label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={dateInputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>To</Label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={dateInputClass} />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList variant="line">
          <TabsTrigger value="sales">
            <IconChartBar data-icon="inline-start" />
            Sales
          </TabsTrigger>
          <TabsTrigger value="products">
            <IconPackage data-icon="inline-start" />
            Top Products
          </TabsTrigger>
          <TabsTrigger value="customers">
            <IconUsersGroup data-icon="inline-start" />
            Customer Sales
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sales">
          <SalesTab active={activeTab === "sales"} from={from} to={to} />
        </TabsContent>
        <TabsContent value="products">
          <ProductsTab active={activeTab === "products"} from={from} to={to} />
        </TabsContent>
        <TabsContent value="customers">
          <CustomersTab active={activeTab === "customers"} from={from} to={to} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function useDebouncedFetch(active: boolean, fetchData: () => Promise<void>) {
  useEffect(() => {
    if (!active) return
    const timeout = setTimeout(() => {
      fetchData()
    }, 300)
    return () => clearTimeout(timeout)
  }, [active, fetchData])
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}

const salesChartConfig = {
  revenue: { label: "Revenue", color: "var(--color-chart-1)" },
  profit: { label: "Profit", color: "var(--color-chart-2)" },
} satisfies ChartConfig

interface SalesTabProps {
  active: boolean
  from: string
  to: string
}

function SalesTab({ active, from, to }: SalesTabProps) {
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === "ADMIN"
  const isOwner = currentUser?.role === "OWNER"
  const showCreatedBy = isAdmin || isOwner

  const [period, setPeriod] = useState<SalesReportPeriod>("day")
  const [createdBy, setCreatedBy] = useState("")
  const [users, setUsers] = useState<User[]>([])

  const [customer, setCustomer] = useState<Customer | null>(null)
  const [customerInput, setCustomerInput] = useState("")
  const [customerItems, setCustomerItems] = useState<Customer[]>([])
  const [hasSearchedCustomer, setHasSearchedCustomer] = useState(false)

  const [report, setReport] = useState<SalesReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)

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

  const searchCustomer = useCallback(async (query: string) => {
    setHasSearchedCustomer(query.trim().length > 0)
    if (!query.trim()) {
      setCustomerItems([])
      return
    }
    try {
      const data = await getCustomers({ search: query.trim(), limit: 20 })
      setCustomerItems(data.customers)
    } catch {
      setCustomerItems([])
    }
  }, [])

  const customerComboboxItems = useMemo(() => {
    if (!customer) return customerItems
    return customerItems.some((c) => c._id === customer._id)
      ? customerItems
      : [customer, ...customerItems]
  }, [customer, customerItems])

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await getSalesReport({
        period,
        from,
        to,
        customer: customer?._id,
        createdBy: createdBy || undefined,
      })
      setReport(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load sales report")
    } finally {
      setIsLoading(false)
    }
  }, [period, from, to, customer, createdBy])

  useDebouncedFetch(active, fetchData)

  const chartData = useMemo(() => {
    if (!report) return []
    return report.breakdown.map((item) => ({
      key: item.key,
      label:
        report.period === "month"
          ? formatMonthlyLabel(item.key)
          : formatDailyLabel(item.key),
      revenue: item.revenue,
      profit: item.profit,
    }))
  }, [report])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label="Period"
          value={period}
          onChange={(v) => setPeriod(v as SalesReportPeriod)}
          options={PERIOD_OPTIONS}
        />
        {showCreatedBy && (
          <SelectField
            label="Created by"
            value={createdBy}
            onChange={setCreatedBy}
            options={[
              { value: "", label: "All owners" },
              ...(isAdmin
                ? users.map((u) => ({ value: u._id, label: u.name }))
                : currentUser
                  ? [{ value: currentUser._id, label: currentUser.name }]
                  : []),
            ]}
          />
        )}
        <div className="flex min-w-56 flex-col gap-1.5">
          <Label>Customer</Label>
          <Combobox
            items={customerComboboxItems}
            value={customer}
            onValueChange={(c) => {
              setCustomer(c as Customer | null)
              if (c) {
                setCustomerInput((c as Customer).name)
                setCustomerItems([c as Customer])
              }
            }}
            inputValue={customerInput}
            onInputValueChange={(value, ctx) => {
              setCustomerInput(value)
              if (ctx.reason === "item-press") return
              if (value.trim() === "") {
                setCustomer(null)
              }
              searchCustomer(value)
            }}
            filter={null}
            itemToStringLabel={(c) => c.name}
            itemToStringValue={(c) => c._id}
          >
            <ComboboxInput placeholder="All customers" className="h-9" />
            <ComboboxContent>
              <ComboboxEmpty>
                {hasSearchedCustomer ? "No customers found." : "Type to search..."}
              </ComboboxEmpty>
              <ComboboxList>
                {(c) => (
                  <ComboboxItem key={c._id} value={c}>
                    {c.name}
                    {c.phone ? ` · ${c.phone}` : ""}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      {isLoading || !report ? (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[76px]" />
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <KpiCard label="Total Invoices" value={report.summary.totalInvoices.toLocaleString()} />
            <KpiCard label="Revenue" value={formatMoney(report.summary.revenue)} />
            <KpiCard label="Tax" value={formatMoney(report.summary.tax)} />
            <KpiCard label="Total Sales" value={formatMoney(report.summary.total)} />
            <KpiCard label="COGS" value={formatMoney(report.summary.cogs)} />
            <KpiCard label="Profit" value={formatMoney(report.summary.profit)} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Revenue vs Profit</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No data in this period
                </p>
              ) : (
                <ChartContainer config={salesChartConfig} className="aspect-auto h-64 w-full">
                  <BarChart data={chartData} margin={{ top: 4, left: 0, right: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      width={56}
                    />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                    <Bar dataKey="revenue" fill="var(--color-chart-1)" radius={4} />
                    <Bar dataKey="profit" fill="var(--color-chart-2)" radius={4} />
                    <ChartLegend content={<ChartLegendContent />} />
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <BreakdownTable items={report.breakdown} period={report.period} />
        </>
      )}
    </div>
  )
}

function BreakdownTable({
  items,
  period,
}: {
  items: SalesBreakdownItem[]
  period: SalesReportPeriod
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
        No sales in this period.
      </p>
    )
  }

  return (
    <div className="rounded-xl border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Period</TableHead>
            <TableHead className="text-right">Invoices</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">Tax</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">COGS</TableHead>
            <TableHead className="text-right">Profit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.key}>
              <TableCell className="font-medium">
                {period === "month" ? formatMonthlyLabel(item.key) : formatDailyLabel(item.key)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {item.totalInvoices.toLocaleString()}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.revenue)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.tax)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.total)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                {formatMoney(item.cogs)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.profit)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

interface ProductsTabProps {
  active: boolean
  from: string
  to: string
}

function ProductsTab({ active, from, to }: ProductsTabProps) {
  const [sort, setSort] = useState<ProductReportSort>("revenue")
  const [limit, setLimit] = useState(10)
  const [report, setReport] = useState<ProductReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await getProductReport({ from, to, sort, limit })
      setReport(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load product report")
    } finally {
      setIsLoading(false)
    }
  }, [from, to, sort, limit])

  useDebouncedFetch(active, fetchData)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label="Sort by"
          value={sort}
          onChange={(v) => setSort(v as ProductReportSort)}
          options={SORT_OPTIONS}
        />
        <SelectField
          label="Limit"
          value={String(limit)}
          onChange={(v) => setLimit(Number(v))}
          options={LIMIT_OPTIONS.map((l) => ({ value: String(l), label: String(l) }))}
        />
      </div>

      {isLoading || !report ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : report.length === 0 ? (
        <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          No products sold in this period.
        </p>
      ) : (
        <ProductReportTable products={report} />
      )}
    </div>
  )
}

function ProductReportTable({ products }: { products: ProductReportItem[] }) {
  return (
    <div className="rounded-xl border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">#</TableHead>
            <TableHead>Product</TableHead>
            <TableHead className="text-right">Qty Sold</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">COGS</TableHead>
            <TableHead className="text-right">Profit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((item, index) => (
            <TableRow key={item.product._id}>
              <TableCell className="font-mono text-muted-foreground">
                {index + 1}
              </TableCell>
              <TableCell>
                <p className="truncate font-medium">{item.product.name}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {item.product.barcode}
                </p>
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {item.quantity.toLocaleString()}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.revenue)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                {formatMoney(item.cogs)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.profit)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

interface CustomersTabProps {
  active: boolean
  from: string
  to: string
}

function CustomersTab({ active, from, to }: CustomersTabProps) {
  const [limit, setLimit] = useState(10)
  const [report, setReport] = useState<CustomerReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await getCustomerReport({ from, to, limit })
      setReport(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load customer report")
    } finally {
      setIsLoading(false)
    }
  }, [from, to, limit])

  useDebouncedFetch(active, fetchData)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label="Limit"
          value={String(limit)}
          onChange={(v) => setLimit(Number(v))}
          options={LIMIT_OPTIONS.map((l) => ({ value: String(l), label: String(l) }))}
        />
      </div>

      {isLoading || !report ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : report.length === 0 ? (
        <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          No customer sales in this period.
        </p>
      ) : (
        <CustomerReportTable customers={report} />
      )}
    </div>
  )
}

function CustomerReportTable({ customers }: { customers: CustomerReportItem[] }) {
  return (
    <div className="rounded-xl border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead className="text-right">Invoices</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Balance</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((item) => (
            <TableRow key={item.customer?._id ?? "walk-in"}>
              <TableCell className="font-medium">
                {item.customer?.name ? (
                  item.customer.name
                ) : (
                  <span className="text-muted-foreground">Walk-in</span>
                )}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {item.invoiceCount.toLocaleString()}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.revenue)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.total)}
              </TableCell>
              <TableCell className="text-right font-mono tabular-nums">
                {formatMoney(item.balance)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
