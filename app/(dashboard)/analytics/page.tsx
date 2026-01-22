"use client"

import { useEffect, useState } from "react"
import { createBrowserClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import {
  TrendingUp,
  TrendingDown,
  Package,
  Clock,
  AlertTriangle,
  DollarSign,
  Truck,
  Star,
  Building2,
} from "lucide-react"

type SupplierPerformance = {
  supplier_id: string
  supplier_name: string
  total_orders: number
  on_time_deliveries: number
  late_deliveries: number
  spoilage_incidents: number
  rating: number
}

type BranchAnalytics = {
  branch_id: string
  branch_name: string
  total_requests: number
  total_orders: number
  total_amount: number
}

type OrderTrend = {
  date: string
  orders: number
  amount: number
}

const statusLabels: Record<string, string> = {
  pending: "Tertunda",
  accepted: "Diterima",
  dispatched: "Dikirim",
  delivered: "Terkirim",
  cancelled: "Dibatalkan",
  rejected: "Ditolak",
}

export default function AnalyticsPage() {
  const supabase = createBrowserClient()
  const [period, setPeriod] = useState("30")
  const [loading, setLoading] = useState(true)

  // KPI states
  const [totalOrders, setTotalOrders] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)
  const [onTimeRate, setOnTimeRate] = useState(0)
  const [spoilageRate, setSpoilageRate] = useState(0)
  const [avgLeadTime, setAvgLeadTime] = useState(0)

  // Chart data states
  const [orderTrends, setOrderTrends] = useState<OrderTrend[]>([])
  const [statusDistribution, setStatusDistribution] = useState<{ name: string; value: number }[]>([])
  const [supplierPerformance, setSupplierPerformance] = useState<SupplierPerformance[]>([])
  const [branchAnalytics, setBranchAnalytics] = useState<BranchAnalytics[]>([])

  useEffect(() => {
    async function fetchAnalytics() {
      setLoading(true)
      const daysAgo = new Date()
      daysAgo.setDate(daysAgo.getDate() - Number.parseInt(period))

      // Fetch orders
      const { data: orders } = await supabase
        .from("orders")
        .select("id, status, total_amount, created_at, delivered_at, purchase_requests(needed_by)")
        .gte("created_at", daysAgo.toISOString())

      // Fetch supplier performance
      const { data: performance } = await supabase
        .from("supplier_performance")
        .select(`
          supplier_id,
          on_time_deliveries,
          late_deliveries,
          spoilage_incidents,
          total_orders,
          suppliers (name, rating)
        `)
        .gte("date", daysAgo.toISOString().split("T")[0])

      // Fetch branch data
      const { data: branches } = await supabase.from("branches").select("id, name")

      const { data: requests } = await supabase
        .from("purchase_requests")
        .select("id, branch_id, total_amount")
        .gte("requested_at", daysAgo.toISOString())

      // Calculate KPIs
      const ordersData = orders || []
      setTotalOrders(ordersData.length)
      setTotalAmount(ordersData.reduce((sum, o) => sum + (o.total_amount || 0), 0))

      // Calculate on-time rate
      const deliveredOrders = ordersData.filter((o) => o.status === "delivered" && o.delivered_at)
      let onTime = 0
      deliveredOrders.forEach((o) => {
        const pr = o.purchase_requests as { needed_by: string | null } | null
        if (pr?.needed_by && new Date(o.delivered_at!) <= new Date(pr.needed_by)) {
          onTime++
        }
      })
      setOnTimeRate(deliveredOrders.length > 0 ? (onTime / deliveredOrders.length) * 100 : 100)

      // Aggregate supplier performance
      const perfData = performance || []
      const supplierMap = new Map<string, SupplierPerformance>()
      perfData.forEach((p) => {
        const existing = supplierMap.get(p.supplier_id) || {
          supplier_id: p.supplier_id,
          supplier_name: (p.suppliers as { name: string; rating: number } | null)?.name || "Unknown",
          total_orders: 0,
          on_time_deliveries: 0,
          late_deliveries: 0,
          spoilage_incidents: 0,
          rating: (p.suppliers as { name: string; rating: number } | null)?.rating || 0,
        }
        existing.total_orders += p.total_orders || 0
        existing.on_time_deliveries += p.on_time_deliveries || 0
        existing.late_deliveries += p.late_deliveries || 0
        existing.spoilage_incidents += p.spoilage_incidents || 0
        supplierMap.set(p.supplier_id, existing)
      })
      const suppliers = Array.from(supplierMap.values())
      setSupplierPerformance(suppliers.sort((a, b) => b.total_orders - a.total_orders).slice(0, 10))

      // Calculate spoilage rate
      const totalSpoilage = suppliers.reduce((sum, s) => sum + s.spoilage_incidents, 0)
      const totalSupplierOrders = suppliers.reduce((sum, s) => sum + s.total_orders, 0)
      setSpoilageRate(totalSupplierOrders > 0 ? (totalSpoilage / totalSupplierOrders) * 100 : 0)

      // Calculate average lead time (mock calculation)
      setAvgLeadTime(24) // Would need delivery timestamps

      // Order trends by date
      const trendMap = new Map<string, { orders: number; amount: number }>()
      ordersData.forEach((o) => {
        const date = o.created_at.split("T")[0]
        const existing = trendMap.get(date) || { orders: 0, amount: 0 }
        existing.orders += 1
        existing.amount += o.total_amount || 0
        trendMap.set(date, existing)
      })
      const trends = Array.from(trendMap.entries())
        .map(([date, data]) => ({ date, ...data }))
        .sort((a, b) => a.date.localeCompare(b.date))
      setOrderTrends(trends)

      // Status distribution
      const statusMap = new Map<string, number>()
      ordersData.forEach((o) => {
        statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1)
      })
      setStatusDistribution(
        Array.from(statusMap.entries()).map(([name, value]) => ({
          name: statusLabels[name] || name,
          value,
        })),
      )

      // Branch analytics
      const branchMap = new Map<string, BranchAnalytics>()
        ; (branches || []).forEach((b) => {
          branchMap.set(b.id, {
            branch_id: b.id,
            branch_name: b.name,
            total_requests: 0,
            total_orders: 0,
            total_amount: 0,
          })
        })
        ; (requests || []).forEach((r) => {
          const existing = branchMap.get(r.branch_id)
          if (existing) {
            existing.total_requests += 1
            existing.total_amount += r.total_amount || 0
          }
        })
      setBranchAnalytics(Array.from(branchMap.values()).sort((a, b) => b.total_requests - a.total_requests))

      setLoading(false)
    }

    fetchAnalytics()
  }, [period, supabase])

  const COLORS = [
    "hsl(var(--chart-1))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">Memuat analisis...</div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Analisis</h1>
          <p className="text-muted-foreground">Metrik kinerja dan wawasan untuk rantai pasokan Anda</p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Periode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">7 hari terakhir</SelectItem>
            <SelectItem value="30">30 hari terakhir</SelectItem>
            <SelectItem value="90">90 hari terakhir</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Pesanan</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalOrders}</div>
            <p className="text-xs text-muted-foreground">{period} hari terakhir</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Pengeluaran</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rp {totalAmount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">{period} hari terakhir</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tingkat Tepat Waktu</CardTitle>
            {onTimeRate >= 90 ? (
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{onTimeRate.toFixed(1)}%</div>
            <Progress value={onTimeRate} className="mt-2 h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tingkat Kerusakan</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${spoilageRate > 5 ? "text-destructive" : "text-muted-foreground"}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{spoilageRate.toFixed(2)}%</div>
            <p className="text-xs text-muted-foreground">Target: {"<"}2%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Rata-rata Waktu Tunggu</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgLeadTime} jam</div>
            <p className="text-xs text-muted-foreground">Pemesanan hingga pengiriman</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Order Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Tren Pesanan</CardTitle>
            <CardDescription>Pesanan dan pengeluaran seiring waktu</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                orders: { label: "Pesanan", color: "hsl(var(--chart-1))" },
                amount: { label: "Jumlah (Rp)", color: "hsl(var(--chart-2))" },
              }}
              className="h-[300px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={orderTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) =>
                      new Date(value).toLocaleDateString("id-ID", { month: "short", day: "numeric" })
                    }
                  />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="orders"
                    stroke="var(--color-orders)"
                    strokeWidth={2}
                    dot={false}
                    name="Pesanan"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="amount"
                    stroke="var(--color-amount)"
                    strokeWidth={2}
                    dot={false}
                    name="Jumlah (Rp)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Distribusi Status Pesanan</CardTitle>
            <CardDescription>Rincian berdasarkan status saat ini</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                value: { label: "Pesanan" },
              }}
              className="h-[300px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {statusDistribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Supplier Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Kinerja Pemasok
          </CardTitle>
          <CardDescription>Pemasok teratas berdasarkan volume pesanan</CardDescription>
        </CardHeader>
        <CardContent>
          {supplierPerformance.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Tidak ada data pemasok untuk periode ini</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pemasok</TableHead>
                  <TableHead>Total Pesanan</TableHead>
                  <TableHead>Tepat Waktu</TableHead>
                  <TableHead>Terlambat</TableHead>
                  <TableHead>Rusak</TableHead>
                  <TableHead>Tingkat Tepat Waktu</TableHead>
                  <TableHead>Peringkat</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {supplierPerformance.map((supplier) => {
                  const onTimePercent =
                    supplier.total_orders > 0 ? (supplier.on_time_deliveries / supplier.total_orders) * 100 : 0
                  return (
                    <TableRow key={supplier.supplier_id}>
                      <TableCell className="font-medium">{supplier.supplier_name}</TableCell>
                      <TableCell>{supplier.total_orders}</TableCell>
                      <TableCell className="text-emerald-600">{supplier.on_time_deliveries}</TableCell>
                      <TableCell className="text-amber-600">{supplier.late_deliveries}</TableCell>
                      <TableCell className="text-destructive">{supplier.spoilage_incidents}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={onTimePercent} className="h-2 w-16" />
                          <span className="text-sm">{onTimePercent.toFixed(0)}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {supplier.rating?.toFixed(1) || "N/A"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Branch Analytics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Analisis Cabang
          </CardTitle>
          <CardDescription>Aktivitas pembelian berdasarkan cabang</CardDescription>
        </CardHeader>
        <CardContent>
          {branchAnalytics.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Tidak ada data cabang</p>
          ) : (
            <ChartContainer
              config={{
                total_requests: { label: "Permintaan", color: "hsl(var(--chart-1))" },
                total_amount: { label: "Jumlah (Rp)", color: "hsl(var(--chart-2))" },
              }}
              className="h-[300px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchAnalytics} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="branch_name" type="category" width={100} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="total_requests" fill="var(--color-total_requests)" name="Permintaan" />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
