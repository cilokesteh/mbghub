"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Search, FileText, Clock, Package, CheckCircle } from "lucide-react"

type PurchaseRequest = {
  id: string
  status: string
  requested_at: string
  needed_by: string | null
  notes: string | null
  total_estimated_amount: number | null
  branches: { name: string } | null
  profiles: { full_name: string } | null
  purchase_items: { id: string }[]
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "Draf", variant: "secondary" },
  open: { label: "Terbuka", variant: "default" },
  matched: { label: "Dicocokkan", variant: "outline" },
  ordered: { label: "Dipesan", variant: "default" },
  dispatched: { label: "Dikirim", variant: "default" },
  delivered: { label: "Terkirim", variant: "default" },
  received: { label: "Diterima", variant: "default" },
  rejected: { label: "Ditolak", variant: "destructive" },
  cancelled: { label: "Dibatalkan", variant: "secondary" },
}

export default function RequestsPage() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [error, setError] = useState<string | null>(null)
  const supabase = createBrowserClient()

  useEffect(() => {
    async function fetchRequests() {
      setLoading(true)
      setError(null)

      try {
        let query = supabase
          .from("purchase_requests")
          .select(`
            id,
            status,
            requested_at,
            needed_by,
            notes,
            total_estimated_amount,
            branches (name),
            profiles:created_by (full_name),
            purchase_items (id)
          `)
          .order("requested_at", { ascending: false })

        if (statusFilter !== "all") {
          query = query.eq("status", statusFilter)
        }

        const { data, error: queryError } = await query

        console.log("[v0] Purchase requests query result:", { data, error: queryError })

        if (queryError) {
          console.error("[v0] Query error:", queryError)
          setError(queryError.message)
          setRequests([])
        } else {
          setRequests((data as unknown as PurchaseRequest[]) || [])
        }
      } catch (err) {
        console.error("[v0] Fetch error:", err)
        setError(err instanceof Error ? err.message : "Gagal mengambil permintaan")
      } finally {
        setLoading(false)
      }
    }
    fetchRequests()
  }, [statusFilter, supabase])

  const filteredRequests = requests.filter(
    (r) =>
      r.branches?.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()),
  )

  const stats = {
    total: requests.length,
    open: requests.filter((r) => r.status === "open").length,
    inProgress: requests.filter((r) => ["matched", "ordered", "dispatched"].includes(r.status)).length,
    completed: requests.filter((r) => ["delivered", "received"].includes(r.status)).length,
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Permintaan Pembelian</h1>
          <p className="text-muted-foreground">Kelola dan lacak semua permintaan pembelian</p>
        </div>
        <Button asChild>
          <Link href="/requests/new">
            <Plus className="mr-2 h-4 w-4" />
            Permintaan Baru
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Permintaan</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Terbuka</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.open}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Sedang Berjalan</CardTitle>
            <Package className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.inProgress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Selesai</CardTitle>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Semua Permintaan</CardTitle>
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
                  <SelectItem value="open">Terbuka</SelectItem>
                  <SelectItem value="matched">Dicocokkan</SelectItem>
                  <SelectItem value="ordered">Dipesan</SelectItem>
                  <SelectItem value="dispatched">Dikirim</SelectItem>
                  <SelectItem value="delivered">Terkirim</SelectItem>
                  <SelectItem value="received">Diterima</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">Memuat permintaan...</div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-8 text-destructive">
              <p>Gagal memuat permintaan: {error}</p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mb-4" />
              <p>Tidak ada permintaan pembelian ditemukan</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID Permintaan</TableHead>
                  <TableHead>Cabang</TableHead>
                  <TableHead>Dibuat Oleh</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Dibutuhkan Pada</TableHead>
                  <TableHead>Jumlah</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-mono text-xs">{request.id.slice(0, 8)}...</TableCell>
                    <TableCell className="font-medium">{request.branches?.name || "—"}</TableCell>
                    <TableCell>{request.profiles?.full_name || "—"}</TableCell>
                    <TableCell>{request.purchase_items?.length || 0} item</TableCell>
                    <TableCell>{request.needed_by ? new Date(request.needed_by).toLocaleDateString() : "—"}</TableCell>
                    <TableCell>Rp {request.total_estimated_amount?.toLocaleString() || "0"}</TableCell>
                    <TableCell>
                      <Badge variant={statusConfig[request.status]?.variant || "default"}>
                        {statusConfig[request.status]?.label || request.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/requests/${request.id}`}>Lihat</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

