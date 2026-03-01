"use client"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Plus, Search, FileText, Clock, CircleAlert, CheckCircle, CircleX, ClipboardList, Loader2, Edit } from "lucide-react"
import { Pagination } from "@/components/ui/pagination"
import { getRequests, cancelRequest, getRequestStats } from "./actions"

type PurchaseOrder = {
  id: string
  purchase_order_number: string
  status: string
  purchased_at: string
  needed_by: string | null
  notes: string | null
  total_estimated_amount: number | null
  branches: { name: string } | null
  branch_id?: string
  profiles: { full_name: string } | null
  purchase_items: { id: string }[]
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "Rancangan", variant: "secondary" },
  open: { label: "Terbuka", variant: "outline" },
  matched: { label: "Dicocokkan", variant: "outline" },
  ordered: { label: "Dipesan", variant: "default" },
  partially_ordered: { label: "Sebagian Dipesan", variant: "default" },
  rejected: { label: "Ditolak", variant: "destructive" },
  cancelled: { label: "Dibatalkan", variant: "destructive" },
}

export default function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 10

  const [requests, setRequests] = useState<PurchaseOrder[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [stats, setStats] = useState({ total: 0, draft: 0, inProgress: 0, completed: 0, rejected: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [error, setError] = useState<string | null>(null)
  const [userRole, setUserRole] = useState<string | null>(null)
  const [userBranchId, setUserBranchId] = useState<string | null>(null)

  // Cancellation State
  const [requestToCancel, setRequestToCancel] = useState<string | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  async function fetchRequests() {
    setLoading(true)
    setError(null)

    try {
      const [result, statsResult] = await Promise.all([
        getRequests(statusFilter, page, limit),
        getRequestStats()
      ])

      if (result.error) {
        setError(result.error)
        setRequests([])
        setTotalCount(0)
      } else {
        setRequests((result.requests as unknown as PurchaseOrder[]) || [])
        setTotalCount(result.count || 0)
        setUserRole(result.userRole || null)
        setUserBranchId(result.userBranchId || null)
      }

      setStats(statsResult)

    } catch (err) {
      console.error("Fetch error:", err)
      setError(err instanceof Error ? err.message : "Gagal mengambil permintaan")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [statusFilter, page])

  const handleCancelClick = (requestId: string) => {
    setRequestToCancel(requestId)
  }

  const confirmCancel = async () => {
    if (!requestToCancel) return
    setIsCancelling(true)

    const result = await cancelRequest(requestToCancel)

    if (result.success) {
      // Refresh list
      await fetchRequests()
      setRequestToCancel(null)
    } else {
      alert(result.error || "Gagal membatalkan permintaan")
    }
    setIsCancelling(false)
  }

  const canCancel = (request: PurchaseOrder) => {
    // 1. Status Check
    const cancellableStatuses = ["open", "matched"]
    if (!cancellableStatuses.includes(request.status)) return false

    // 2. Role Check
    if (userRole === "admin") return true
    if (userRole === "branch" && userBranchId === request.branch_id) return true

    return false
  }

  const canEdit = (request: PurchaseOrder) => {
    // Only draft requests can be edited
    if (request.status !== "draft") return false;

    // Role Check
    if (userRole === "admin") return true;
    if (userRole === "branch" && userBranchId === request.branch_id) return true;

    return false;
  }

  const filteredRequests = requests.filter(
    (r) =>
      r.branches?.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()),
  )

  const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Permintaan Pembelian</h1>
          <p className="text-muted-foreground">Kelola dan lacak semua permintaan pembelian</p>
        </div>
        {(userRole === 'admin' || userRole === 'branch') && (
          <Button asChild>
            <Link href="/requests/new">
              <Plus className="mr-2 h-4 w-4" />
              Permintaan Baru
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {/* Stats cards... same as before */}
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
            <CardTitle className="text-sm font-medium">
              {userRole === "branch" ? "Rancangan" : "Ditolak"}
            </CardTitle>
            {userRole === "branch" ? (
              <CircleAlert className="h-4 w-4 text-amber-500" />
            ) : (
              <CircleX className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {userRole === "branch" ? stats.draft : stats.rejected}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Sedang Berjalan</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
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
                  <SelectItem value="draft">Draf</SelectItem>
                  <SelectItem value="open">Terbuka</SelectItem>
                  <SelectItem value="matched">Dicocokkan</SelectItem>
                  <SelectItem value="ordered">Dipesan</SelectItem>
                  <SelectItem value="dispatched">Dikirim</SelectItem>
                  <SelectItem value="delivered">Terkirim</SelectItem>
                  <SelectItem value="received">Diterima</SelectItem>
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
                  <TableHead>No Permintaan</TableHead>
                  {userRole !== "branch" && <TableHead>Cabang</TableHead>}
                  <TableHead>Dibuat Oleh</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Dibutuhkan Pada</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-mono text-xs">{request.purchase_order_number || request.id.slice(0, 8)}</TableCell>
                    {userRole !== "branch" && <TableCell className="font-medium">{request.branches?.name || "—"}</TableCell>}
                    <TableCell>{request.profiles?.full_name || "—"}</TableCell>
                    <TableCell>{request.purchase_items?.length || 0} item</TableCell>
                    <TableCell>{request.needed_by ? new Date(request.needed_by).toLocaleDateString() : "—"}</TableCell>
                    <TableCell>
                      <Badge variant={statusConfig[request.status]?.variant || "default"}>
                        {statusConfig[request.status]?.label || request.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="flex gap-1">
                      {canEdit(request) && (
                        <Button variant="ghost" size="sm" title="Ubah" asChild>
                          <Link href={`/requests/${request.id}/edit`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                      )}
                      {canCancel(request) && (
                        <Button variant="ghost" size="sm" title="Batal" onClick={() => handleCancelClick(request.id)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                          <CircleX className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" title="Detail" asChild>
                        <Link href={`/requests/${request.id}`}>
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
              <Pagination currentPage={page} totalPages={totalPages} baseUrl="/requests" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={!!requestToCancel} onOpenChange={(open) => !open && setRequestToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan Permintaan?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan mengubah status permintaan ini menjadi "Dibatalkan". Apakah Anda yakin?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>Tidak</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmCancel(); }} disabled={isCancelling} className="bg-destructive hover:bg-destructive/90">
              {isCancelling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Membatalkan...
                </>
              ) : "Ya, Batalkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
