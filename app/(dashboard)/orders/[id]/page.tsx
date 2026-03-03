"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  getOrderDetail,
  updateOrderStatus as updateOrderStatusAction,
  processOrderReceipt,
  OrderDetail,
  Delivery,
} from "./actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ArrowLeft, Building2, Truck, Package, Clock, CheckCircle, AlertTriangle, Star, Loader2 } from "lucide-react"
import { Pagination } from "@/components/ui/pagination"
import { Input } from "@/components/ui/input"

export default function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const router = useRouter()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [itemsCount, setItemsCount] = useState(0)
  const [delivery, setDelivery] = useState<Delivery | null>(null)
  const [userRole, setUserRole] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [qcOpen, setQcOpen] = useState(false)
  const [qcPassed, setQcPassed] = useState(true)
  const [qcNotes, setQcNotes] = useState("")
  const [spoilageReport, setSpoilageReport] = useState(false)
  const [rating, setRating] = useState(5)
  const [receivedItemsQty, setReceivedItemsQty] = useState<Record<string, number>>({})
  const [submitting, setSubmitting] = useState(false)

  const { id: orderId } = use(params)
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 10

  useEffect(() => {
    async function fetchData() {
      try {
        const { order, itemsCount, delivery, userRole } = await getOrderDetail(orderId, page, limit)
        setOrder(order)
        setItemsCount(itemsCount ?? 0)
        setDelivery(delivery)
        setUserRole(userRole)
      } catch (error) {
        console.error("Failed to fetch order details:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [orderId, page, limit])

  async function updateOrderStatus(newStatus: string) {
    if (!order) return
    try {
      await updateOrderStatusAction(orderId, newStatus, order.purchase_orders?.id)
      setOrder((prev) => (prev ? { ...prev, status: newStatus } : null))

      // Optimistically update timestamps based on status
      const now = new Date().toISOString()
      if (newStatus === "accepted") setOrder((prev) => (prev ? { ...prev, accepted_at: now } : null))
      if (newStatus === "dispatched") setOrder((prev) => (prev ? { ...prev, dispatched_at: now } : null))
      if (newStatus === "delivered") setOrder((prev) => (prev ? { ...prev, delivered_at: now } : null))

    } catch (error) {
      console.error("Failed to update status:", error)
    }
  }

  async function submitQualityCheck() {
    if (!order?.suppliers?.id || !order?.purchase_orders?.id || !order.purchase_orders?.branches?.id) return

    try {
      setSubmitting(true)

      const itemsToReceive = order.order_items.map(item => ({
        orderItemId: item.id,
        productId: item.products?.id as string,
        orderedQty: item.qty,
        receivedQty: receivedItemsQty[item.id] !== undefined ? receivedItemsQty[item.id] : item.qty,
        unitPrice: item.unit_price
      }))

      await processOrderReceipt(
        orderId,
        order.suppliers.id,
        order.purchase_orders.branches.id,
        order.purchase_orders.id,
        itemsToReceive,
        {
          passed: qcPassed,
          notes: qcNotes,
          spoilage: spoilageReport,
          rating,
        }
      )

      const hasDiscrepancy = itemsToReceive.some(item => item.orderedQty !== item.receivedQty)
      const newStatus = hasDiscrepancy ? "partially_received" : "received"

      // Update local state
      setDelivery({
        id: "", // ID not immediately available but not needed for display
        driver_name: null,
        vehicle_plate: null,
        eta: null,
        actual_arrival: new Date().toISOString(),
        quality_passed: qcPassed,
        condition_notes: qcNotes,
      })

      setOrder((prev) => (prev ? { ...prev, status: newStatus, delivered_at: new Date().toISOString() } : null))
      setQcOpen(false)
    } catch (error) {
      console.error("Failed to submit QC:", error)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-muted-foreground mb-4">Pesanan tidak ditemukan</p>
        <Button asChild>
          <Link href="/orders">Kembali ke Pesanan</Link>
        </Button>
      </div>
    )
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
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Pesanan #{order.id.slice(0, 8)}</h1>
            <p className="text-muted-foreground">Dibuat {new Date(order.created_at).toLocaleString()}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {order.status === "pending" && userRole === "supplier" && (
            <Button onClick={() => updateOrderStatus("accepted")}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Terima Pesanan
            </Button>
          )}
          {order.status === "accepted" && userRole === "supplier" && (
            <Button onClick={() => updateOrderStatus("dispatched")}>
              <Truck className="mr-2 h-4 w-4" />
              Tandai Dikirim
            </Button>
          )}
          {order.status === "dispatched" && userRole === "branch" && (
            <Dialog open={qcOpen} onOpenChange={setQcOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Package className="mr-2 h-4 w-4" />
                  Konfirmasi Diterima
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Penerimaan Barang (Goods Receipt)</DialogTitle>
                  <DialogDescription>Memverifikasi barang yang tiba sesuai dengan pesanan.</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-6 py-4">
                  <div className="border rounded-md overflow-hidden">
                    <Table>
                      <TableHeader className="bg-muted">
                        <TableRow>
                          <TableHead>Produk</TableHead>
                          <TableHead>SKU</TableHead>
                          <TableHead>Pesan</TableHead>
                          <TableHead>Diterima</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {order.order_items?.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.products?.name}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{item.products?.sku || "-"}</TableCell>
                            <TableCell>{item.qty} {item.unit}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  min="0"
                                  max={item.qty}
                                  className="w-24"
                                  value={receivedItemsQty[item.id] !== undefined ? receivedItemsQty[item.id] : item.qty}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value) || 0
                                    setReceivedItemsQty(prev => ({
                                      ...prev,
                                      [item.id]: Math.min(val, item.qty) // prevent over-receiving
                                    }))
                                  }}
                                />
                                <span className="text-sm text-muted-foreground">{item.unit}</span>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="flex flex-col gap-4 p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-medium text-sm">Penilaian Pemasok & Kualitas</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="qcPassed"
                          checked={qcPassed}
                          onCheckedChange={(checked) => setQcPassed(checked as boolean)}
                        />
                        <Label htmlFor="qcPassed">Kualitas Lulus Sesuai Standar</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="spoilage"
                          checked={spoilageReport}
                          onCheckedChange={(checked) => setSpoilageReport(checked as boolean)}
                        />
                        <Label htmlFor="spoilage" className="text-destructive">
                          Ada Barang Rusak / Busuk
                        </Label>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 mt-2">
                      <Label>Penilaian Pemasok</Label>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button key={star} type="button" onClick={() => setRating(star)} className="p-1">
                            <Star
                              className={`h-6 w-6 ${star <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"
                                }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 mt-2">
                      <Label htmlFor="notes">Catatan Penerimaan (Termasuk jika ada kekurangan/kerusakan)</Label>
                      <Textarea
                        id="notes"
                        placeholder="Catatan tentang kondisi barang, alasan kekurangan..."
                        value={qcNotes}
                        onChange={(e) => setQcNotes(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setQcOpen(false)} disabled={submitting}>
                    Batal
                  </Button>
                  <Button onClick={submitQualityCheck} disabled={submitting}>
                    {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Simpan Penerimaan
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-2">
        <Badge
          variant={
            order.status === "delivered"
              ? "default"
              : order.status === "rejected" || order.status === "cancelled"
                ? "destructive"
                : "secondary"
          }
          className="text-sm px-3 py-1"
        >
          {order.status === "pending" && <Clock className="mr-1 h-3 w-3" />}
          {order.status === "accepted" && <CheckCircle className="mr-1 h-3 w-3" />}
          {order.status === "dispatched" && <Truck className="mr-1 h-3 w-3" />}
          {order.status === "delivered" && <Package className="mr-1 h-3 w-3" />}
          {{
            pending: "Tertunda",
            accepted: "Diterima",
            dispatched: "Dikirim",
            delivered: "Terkirim",
            cancelled: "Dibatalkan",
            rejected: "Ditolak",
          }[order.status] || order.status}
        </Badge>
        {userRole === "supplier" || userRole === "organization" && (
          <>
            <span className="text-muted-foreground">|</span>
            <span className="text-lg font-semibold">Rp {order.total_amount?.toLocaleString() || "0"}</span>
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Supplier Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Pemasok
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p className="font-medium text-lg">{order.suppliers?.name}</p>
            <p className="text-sm text-muted-foreground">{order.suppliers?.address}</p>
            <p className="text-sm">{order.suppliers?.contact_phone}</p>
          </CardContent>
        </Card>

        {/* Branch Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Tujuan Pengiriman
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p className="font-medium text-lg">{order.purchase_orders?.branches?.name}</p>
            <p className="text-sm text-muted-foreground">{order.purchase_orders?.branches?.address}</p>
            {order.purchase_orders?.needed_by && (
              <p className="text-sm">
                <span className="text-muted-foreground">Dibutuhkan pada:</span>{" "}
                {new Date(order.purchase_orders.needed_by).toLocaleString()}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Waktu Pesanan</CardTitle>
            <CardDescription>Lacak kemajuan pesanan ini</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                  <Package className="h-5 w-5 text-primary-foreground" />
                </div>
                <div>
                  <p className="font-medium">Pesanan Dibuat</p>
                  <p className="text-sm text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
                </div>
              </div>
              {order.accepted_at && (
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-medium">Pesanan Diterima</p>
                    <p className="text-sm text-muted-foreground">{new Date(order.accepted_at).toLocaleString()}</p>
                  </div>
                </div>
              )}
              {order.dispatched_at && (
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                    <Truck className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-medium">Pesanan Dikirim</p>
                    <p className="text-sm text-muted-foreground">{new Date(order.dispatched_at).toLocaleString()}</p>
                  </div>
                </div>
              )}
              {order.delivered_at && (
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium">Pesanan Terkirim</p>
                    <p className="text-sm text-muted-foreground">{new Date(order.delivered_at).toLocaleString()}</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Order Items List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Barang yang Dipesan
          </CardTitle>
          <CardDescription>{itemsCount || 0} barang dalam pesanan ini</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Jumlah</TableHead>
                {userRole === "supplier" || userRole === "organization" && (
                  <>
                    <TableHead>Harga Satuan</TableHead>
                    <TableHead>Total Harga</TableHead>
                  </>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.order_items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.products?.name}</TableCell>
                  <TableCell className="font-mono text-sm">{item.products?.sku || "-"}</TableCell>
                  <TableCell>
                    {item.qty} {item.unit}
                  </TableCell>
                  {userRole === "supplier" || userRole === "organization" && (
                    <>
                      <TableCell>Rp {item.unit_price.toLocaleString("id-ID")}</TableCell>
                      <TableCell>Rp {item.total_price.toLocaleString("id-ID")}</TableCell>
                    </>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <div className="mt-4">
              <Pagination currentPage={page} totalPages={totalPages} baseUrl={`/orders/${orderId}`} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delivery Details */}
      {delivery && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-4 w-4" />
              Detail Pengiriman
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {delivery.driver_name && (
              <div>
                <p className="text-sm text-muted-foreground">Pengemudi</p>
                <p className="font-medium">{delivery.driver_name}</p>
              </div>
            )}
            {delivery.vehicle_plate && (
              <div>
                <p className="text-sm text-muted-foreground">Kendaraan</p>
                <p className="font-medium">{delivery.vehicle_plate}</p>
              </div>
            )}
            {delivery.quality_passed !== null && (
              <div>
                <p className="text-sm text-muted-foreground">Pemeriksaan Kualitas</p>
                <Badge variant={delivery.quality_passed ? "default" : "destructive"}>
                  {delivery.quality_passed ? "Lulus" : "Gagal"}
                </Badge>
              </div>
            )}
            {delivery.condition_notes && (
              <div className="md:col-span-2">
                <p className="text-sm text-muted-foreground">Catatan</p>
                <p>{delivery.condition_notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Warning for late delivery */}
      {order.purchase_orders?.needed_by &&
        new Date(order.purchase_orders.needed_by) < new Date() &&
        order.status !== "delivered" && (
          <Card className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
            <CardContent className="flex items-center gap-3 py-4">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <p className="text-amber-700 dark:text-amber-400">
                Pesanan ini melewati tanggal yang dibutuhkan. Harap hubungi pemasok.
              </p>
            </CardContent>
          </Card>
        )}
    </div>
  )
}
