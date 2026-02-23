"use client"

import type React from "react"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { getOrders, getOrderStats, Order } from "./actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Package, Clock, Truck, CheckCircle, XCircle, ClipboardList, Loader2, AlertTriangle } from "lucide-react"
import { Pagination } from "@/components/ui/pagination"

const statusConfig: Record<
  string,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode }
> = {
  pending: { label: "Tertunda", variant: "secondary", icon: <Clock className="h-3 w-3" /> },
  accepted: { label: "Diterima", variant: "default", icon: <CheckCircle className="h-3 w-3" /> },
  dispatched: { label: "Dikirim", variant: "default", icon: <Truck className="h-3 w-3" /> },
  delivered: { label: "Terkirim", variant: "default", icon: <Package className="h-3 w-3" /> },
  partially_received: { label: "Diterima Sebagian", variant: "destructive", icon: <AlertTriangle className="h-3 w-3" /> },
  received: { label: "Diterima Lengkap", variant: "default", icon: <CheckCircle className="h-3 w-3" /> },
  cancelled: { label: "Dibatalkan", variant: "secondary", icon: <XCircle className="h-3 w-3" /> },
  rejected: { label: "Ditolak", variant: "destructive", icon: <XCircle className="h-3 w-3" /> },
}

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 10

  const [orders, setOrders] = useState<Order[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [stats, setStats] = useState({ total: 0, pending: 0, inTransit: 0, delivered: 0 })
  const [userRole, setUserRole] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  useEffect(() => {
    async function fetchOrders() {
      setLoading(true)
      try {
        const [ordersResult, statsResult] = await Promise.all([
          getOrders(statusFilter, page, limit),
          getOrderStats()
        ])
        setOrders(ordersResult.orders)
        setTotalCount(ordersResult.count)
        setUserRole(ordersResult.userRole)
        setStats(statsResult)
      } catch (error) {
        console.error("Failed to fetch orders:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchOrders()
  }, [statusFilter, page])

  const filteredOrders = orders.filter(
    (o) =>
      o.suppliers?.name?.toLowerCase().includes(search.toLowerCase()) ||
      o.branches?.name?.toLowerCase().includes(search.toLowerCase()),
  )

  const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Pesanan</h1>
        <p className="text-muted-foreground">Lacak dan kelola pesanan pemasok</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Pesanan</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tertunda</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Dalam Pengiriman</CardTitle>
            <Truck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.inTransit}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Terkirim</CardTitle>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.delivered}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Semua Pesanan</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari..."
                  className="pl-8 w-[200px]"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="pending">Tertunda</SelectItem>
                  <SelectItem value="accepted">Diterima</SelectItem>
                  <SelectItem value="dispatched">Dikirim</SelectItem>
                  <SelectItem value="delivered">Terkirim</SelectItem>
                  <SelectItem value="cancelled">Dibatalkan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mb-4" />
              <p>Tidak ada pesanan ditemukan</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No Pesanan</TableHead>
                  {(userRole !== "supplier") && (
                    <TableHead>Pemasok</TableHead>
                  )}
                  {['organization', 'supplier', 'admin'].includes(userRole!) && (
                    <>
                      <TableHead>Cabang</TableHead>
                      <TableHead>Jumlah</TableHead>
                    </>
                  )}
                  <TableHead>Status</TableHead>
                  <TableHead>Dibuat</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs">{order.order_number}</TableCell>
                    {(userRole !== "supplier") && (
                      <TableCell className="font-medium">{order.suppliers?.name || "—"}</TableCell>
                    )}
                    {['organization', 'supplier', 'admin'].includes(userRole!) && (
                      <>
                        <TableCell>{order.branches?.name || "—"}</TableCell>
                        <TableCell>Rp {order.total_amount?.toLocaleString() || "0"}</TableCell>
                      </>
                    )}
                    <TableCell>
                      <Badge
                        variant={statusConfig[order.status]?.variant || "default"}
                        className="flex items-center gap-1 w-fit"
                      >
                        {statusConfig[order.status]?.icon}
                        {statusConfig[order.status]?.label || order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" title="Detail" asChild>
                        <Link href={`/orders/${order.id}`}>
                          <ClipboardList className="h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {totalPages > 1 && (
            <div className="mt-4">
              <Pagination currentPage={page} totalPages={totalPages} baseUrl="/orders" />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
