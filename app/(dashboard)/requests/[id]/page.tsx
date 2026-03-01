"use client"

import { useEffect, useState, useCallback, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { getRequestDetails, updateRequestStatus, submitOrder, PurchaseOrderDetail, PurchaseItemDetail, OrderDetail } from "./actions"
import { RemoveSupplierDialog } from "./remove-supplier-dialog"
import { Pagination } from "@/components/ui/pagination"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, MapPin, Calendar, User, Package, CheckCircle, Clock, Truck, Loader2, CircleX, Search, ShoppingCart, ShoppingBasket, ClipboardList } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

const statusSteps = [
  "draft",
  "open",
  "matched",
  "ordered",
  "partially_ordered",
  "rejected",
  "cancelled"
]

export default function RequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const router = useRouter()
  const { id } = use(params)
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 10

  const [request, setRequest] = useState<PurchaseOrderDetail | null>(null)
  const [items, setItems] = useState<PurchaseItemDetail[]>([])
  const [itemsCount, setItemsCount] = useState(0)
  const [matchedItemsCount, setMatchedItemsCount] = useState(0)
  const [orders, setOrders] = useState<OrderDetail[]>([])
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState<string | null>(null)
  const [isRejecting, setIsRejecting] = useState(false)

  const requestId = typeof id === "string" ? id : undefined

  const fetchData = useCallback(async () => {
    if (!requestId) {
      setLoading(false)
      return
    }

    const { request, items, itemsCount, matchedItemsCount, orders, userRole, error } = await getRequestDetails(requestId, page, limit)

    if (error) {
      console.error("Error fetching request details:", error)
    }

    setRequest(request)
    setItems(items)
    setItemsCount(itemsCount)
    setMatchedItemsCount(matchedItemsCount || 0)
    setOrders(orders)
    setUserRole(userRole || null)
    setLoading(false)
  }, [requestId, page, limit])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function updateStatus(newStatus: string) {
    if (!requestId) return

    if (newStatus === "rejected") setIsRejecting(true)

    const result = await updateRequestStatus(requestId, newStatus)

    if (result.success) {
      setRequest((prev) => (prev ? { ...prev, status: newStatus } : null))
    } else {
      console.error("Failed to update status:", result.error)
      alert(result.error || "Gagal memperbarui status")
    }
    setIsRejecting(false)
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!request) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-muted-foreground mb-4">Permintaan tidak ditemukan</p>
        <Button asChild>
          <Link href="/requests">Kembali ke Permintaan</Link>
        </Button>
      </div>
    )
  }

  const currentStep = statusSteps.indexOf(request.status)

  const statusLabels: Record<string, string> = {
    draft: "Rancangan",
    open: "Terbuka",
    matched: "Dicocokkan",
    ordered: "Dipesan",
    partially_ordered: "Dipesan Sebagian",
    cancelled: "Dibatalkan",
    rejected: "Ditolak",
  }

  const totalPages = itemsCount ? Math.ceil(itemsCount / limit) : 1

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Permintaan #{request.purchase_order_number}</h1>
            <p className="text-muted-foreground">Dibuat pada {new Date(request.purchased_at).toLocaleDateString("id-ID")}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {request.status === "open" && (userRole === "organization" || userRole === "admin") && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <CircleX className="mr-2 h-4 w-4" />
                  Tolak
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Tolak Permintaan?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Apakah Anda yakin ingin menolak permintaan ini? Status akan berubah menjadi "Ditolak".
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={(e) => { e.preventDefault(); updateStatus("rejected"); }} className="bg-destructive hover:bg-destructive/90">
                    {isRejecting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Menolak...
                      </>
                    ) : "Ya, Tolak"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-2">
        <Badge
          variant={
            request.status === "ordered" || request.status === "partially_ordered"
              ? "default"
              : request.status === "rejected" || request.status === "cancelled"
                ? "destructive"
                : "secondary"
          }
          className="text-sm px-3 py-1"
        >
          {request.status === "open" && <Clock className="mr-1 h-3 w-3" />}
          {request.status === "ordered" && <ShoppingCart className="mr-1 h-3 w-3" />}
          {request.status === "partially_ordered" && <ShoppingBasket className="mr-1 h-3 w-3" />}
          {statusLabels[request.status] || request.status}
        </Badge>
        {request.status === "open" && userRole === "organization" && (
          <>
            <span className="text-muted-foreground">|</span>
            <span className="text-lg font-semibold">Rp {request.total_estimated_amount?.toLocaleString() || "0"}</span>
          </>
        )}
      </div>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Progres Permintaan</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            {statusSteps.map((step, index) => (
              <div key={step} className="flex flex-col items-center flex-1">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${index <= currentStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                >
                  {index < currentStep ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : index === currentStep ? (
                    <Clock className="h-5 w-5" />
                  ) : (
                    index + 1
                  )}
                </div>
                <span className="text-xs mt-2 capitalize">{statusLabels[step] || step}</span>
                {index < statusSteps.length - 1 && (
                  <div
                    className={`absolute h-0.5 w-full top-5 left-1/2 ${index < currentStep ? "bg-primary" : "bg-muted"
                      }`}
                  />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Cabang
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{request.branches?.name}</p>
            <p className="text-sm text-muted-foreground">{request.branches?.address}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Dibutuhkan Pada
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">
              {request.needed_by ? new Date(request.needed_by).toLocaleString("id-ID") : "Tidak ada tenggat waktu"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Diminta Oleh
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{request.users?.full_name}</p>
            <p className="text-sm text-muted-foreground">{request.users?.email}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Barang yang Diminta
          </CardTitle>
          <CardDescription>{items.length} barang dalam permintaan ini</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Jumlah</TableHead>
                {request.status === "open" && userRole === "organization" && (
                  <>
                    <TableHead>Pemasok</TableHead>
                    <TableHead>Estimasi Harga</TableHead>
                  </>
                )}
                <TableHead>Tingkat Kerentanan</TableHead>
                {request.status === "open" && userRole === "organization" && (
                  <TableHead>Aksi</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.products?.name}</TableCell>
                  <TableCell className="font-mono text-sm">{item.products?.sku}</TableCell>
                  <TableCell>
                    {item.qty} {item.unit}
                  </TableCell>
                  {request.status === "open" && userRole === "organization" && (
                    <>
                      <TableCell>
                        {item.suppliers?.name || "-"}
                      </TableCell>
                      <TableCell>
                        {item.estimated_price ? `Rp ${item.estimated_price.toLocaleString("id-ID")}` : "-"}
                      </TableCell>
                    </>
                  )}
                  <TableCell>
                    <Badge
                      variant={
                        (item.products?.perishability_score || 0) >= 7
                          ? "destructive"
                          : (item.products?.perishability_score || 0) >= 4
                            ? "default"
                            : "secondary"
                      }
                    >
                      {item.products?.perishability_score || 0}/10
                    </Badge>
                  </TableCell>
                  {request.status === "open" && userRole === "organization" && (
                    <TableCell className="flex gap-1">
                      <Button variant="ghost" size="sm" title="Cari Pemasok" asChild>
                        <Link href={`/products/${item.products?.id}?purchaseItemId=${item.id}`}>
                          <Search className="h-4 w-4" />
                        </Link>
                      </Button>
                      {item.supplier_product_id && (
                        <RemoveSupplierDialog purchaseItemId={item.id} onSuccess={fetchData} />
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <div className="mt-4">
              <Pagination currentPage={page} totalPages={totalPages} baseUrl={`/requests/${requestId}`} />
            </div>
          )}
        </CardContent>
      </Card>

      {orders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-4 w-4" />
              Pesanan
            </CardTitle>
            <CardDescription>Pesanan dibuat dari permintaan ini</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No Pesanan</TableHead>
                  <TableHead>Pemasok</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dibuat</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs">{order.order_number}</TableCell>
                    <TableCell>{order.suppliers?.name}</TableCell>
                    <TableCell>Rp {order.total_amount?.toLocaleString("id-ID")}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(order.created_at).toLocaleDateString("id-ID")}</TableCell>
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
          </CardContent>
        </Card>
      )}

      {request.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Catatan</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{request.notes}</p>
          </CardContent>
        </Card>
      )}

      {/* Sticky Footer for Submit Order */}
      {userRole === "organization" && ["open", "matched"].includes(request.status) && (
        <div className="flex items-center gap-4">
          <SubmitOrderButton
            totalItemsCount={itemsCount}
            matchedItemsCount={matchedItemsCount}
            onSubmit={async () => {
              const result = await submitOrder(requestId!)
              if (result.error) {
                alert(result.error)
              } else {
                router.back()
              }
            }}
          />
        </div>
      )}
    </div>
  )
}

function SubmitOrderButton({ totalItemsCount, matchedItemsCount, onSubmit }: { totalItemsCount: number, matchedItemsCount: number, onSubmit: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const isPartial = matchedItemsCount < totalItemsCount
  const hasAnySupplier = matchedItemsCount > 0

  const handleSubmit = async () => {
    setSubmitting(true)
    await onSubmit()
    setSubmitting(false)
    setOpen(false)
  }

  if (!hasAnySupplier) {
    return (
      <Button disabled title="Tetapkan pemasok setidaknya untuk satu barang">
        Buat Pesanan
      </Button>
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button>
          Buat Pesanan
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isPartial ? "Buat Pesanan Parsial?" : "Konfirmasi Pesanan"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isPartial
              ? `Hanya ${matchedItemsCount} dari ${totalItemsCount} barang yang memiliki pemasok. Pesanan hanya akan dibuat untuk barang yang sudah memiliki pemasok. Status permintaan akan menjadi "Dipesan Sebagian".`
              : `Akan membuat pesanan untuk semua ${totalItemsCount} barang ke pemasok yang telah ditentukan. Status permintaan akan menjadi "Dipesan".`
            }
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction onClick={(e) => { e.preventDefault(); handleSubmit(); }}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Memproses...
              </>
            ) : "Ya, Buat Pesanan"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
