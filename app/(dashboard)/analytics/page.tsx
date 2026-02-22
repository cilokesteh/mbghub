"use client"

import { useEffect, useState } from "react"
import { getAnalyticsData, OrderTrendMetric, SupplierPerformanceMetric, BranchAnalyticsMetric } from "./actions"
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
  Loader2,
} from "lucide-react"

export default function AnalyticsPage() {
  const [period, setPeriod] = useState("30")
  const [loading, setLoading] = useState(true)

  // KPI states
  const [totalOrders, setTotalOrders] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)
  const [onTimeRate, setOnTimeRate] = useState(0)
  const [spoilageRate, setSpoilageRate] = useState(0)
  const [avgLeadTime, setAvgLeadTime] = useState(0)

  // Chart data states
  const [orderTrends, setOrderTrends] = useState<OrderTrendMetric[]>([])
  const [statusDistribution, setStatusDistribution] = useState<{ name: string; value: number }[]>([])
  const [supplierPerformance, setSupplierPerformance] = useState<SupplierPerformanceMetric[]>([])
  const [branchAnalytics, setBranchAnalytics] = useState<BranchAnalyticsMetric[]>([])

  useEffect(() => {
    async function fetchAnalytics() {
      setLoading(true)
      try {
        const data = await getAnalyticsData(period)

        setTotalOrders(data.totalOrders)
        setTotalAmount(data.totalAmount)
        setOnTimeRate(data.onTimeRate)
        setSpoilageRate(data.spoilageRate)
        setAvgLeadTime(data.avgLeadTime)
        setOrderTrends(data.orderTrends)
        setStatusDistribution(data.statusDistribution)
        setSupplierPerformance(data.supplierPerformance)
        setBranchAnalytics(data.branchAnalytics)
      } catch (error) {
        console.error("Failed to fetch analytics:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchAnalytics()
  }, [period])

  const COLORS = [
    "hsl(var(--chart-1))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
  ]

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
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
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
            )}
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
