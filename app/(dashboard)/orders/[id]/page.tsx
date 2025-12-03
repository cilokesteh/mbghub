"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { createBrowserClient } from "@/lib/supabase/client"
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
import { ArrowLeft, Building2, Truck, Package, Clock, CheckCircle, AlertTriangle, Star } from "lucide-react"

type Order = {
  id: string
  status: string
  total_amount: number
  created_at: string
  accepted_at: string | null
  dispatched_at: string | null
  delivered_at: string | null
  tracking_info: Record<string, unknown>
  suppliers: { id: string; name: string; contact_phone: string; address: string } | null
  purchase_requests: {
    id: string
    needed_by: string | null
    branches: { name: string; address: string } | null
  } | null
}

type Delivery = {
  id: string
  driver_name: string | null
  vehicle_plate: string | null
  eta: string | null
  actual_arrival: string | null
  quality_passed: boolean | null
  condition_notes: string | null
}

export default function OrderDetailPage() {
  const params = useParams()
  const supabase = createBrowserClient()
  const [order, setOrder] = useState<Order | null>(null)
  const [delivery, setDelivery] = useState<Delivery | null>(null)
  const [loading, setLoading] = useState(true)
  const [qcOpen, setQcOpen] = useState(false)
  const [qcPassed, setQcPassed] = useState(true)
  const [qcNotes, setQcNotes] = useState("")
  const [spoilageReport, setSpoilageReport] = useState(false)
  const [rating, setRating] = useState(5)

  const orderId = params.id as string

  useEffect(() => {
    async function fetchData() {
      const [orderRes, deliveryRes] = await Promise.all([
        supabase
          .from("orders")
          .select(`
            id, status, total_amount, created_at, accepted_at, dispatched_at, delivered_at, tracking_info,
            suppliers (id, name, contact_phone, address),
            purchase_requests (id, needed_by, branches (name, address))
          `)
          .eq("id", orderId)
          .single(),
        supabase.from("deliveries").select("*").eq("order_id", orderId).maybeSingle(),
      ])

      setOrder(orderRes.data as Order)
      setDelivery(deliveryRes.data as Delivery)
      setLoading(false)
    }
    fetchData()
  }, [orderId, supabase])

  async function updateOrderStatus(newStatus: string) {
    const updates: Record<string, unknown> = { status: newStatus }
    if (newStatus === "accepted") updates.accepted_at = new Date().toISOString()
    if (newStatus === "dispatched") updates.dispatched_at = new Date().toISOString()
    if (newStatus === "delivered") updates.delivered_at = new Date().toISOString()

    await supabase.from("orders").update(updates).eq("id", orderId)
    setOrder((prev) => (prev ? { ...prev, ...updates, status: newStatus } : null))

    // Update purchase request status
    if (order?.purchase_requests?.id) {
      await supabase
        .from("purchase_requests")
        .update({ status: newStatus === "delivered" ? "delivered" : "dispatched" })
        .eq("id", order.purchase_requests.id)
    }
  }

  async function submitQualityCheck() {
    if (!order?.suppliers?.id || !order?.purchase_requests) return

    // Create/update delivery record
    await supabase.from("deliveries").upsert({
      order_id: orderId,
      actual_arrival: new Date().toISOString(),
      quality_passed: qcPassed,
      condition_notes: qcNotes,
    })

    // Create review
    await supabase.from("reviews").insert({
      order_id: orderId,
      supplier_id: order.suppliers.id,
      branch_id: order.purchase_requests.branches ? undefined : undefined, // Would need branch_id
      rating,
      comment: qcNotes,
      spoilage_report: spoilageReport,
    })

    // Update order status
    await updateOrderStatus("delivered")

    // Update purchase request to received
    await supabase.from("purchase_requests").update({ status: "received" }).eq("id", order.purchase_requests.id)

    setQcOpen(false)
  }

  if (loading) {
    return <div className="flex items-center justify-center py-12 text-muted-foreground">Loading order details...</div>
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-muted-foreground mb-4">Order not found</p>
        <Button asChild>
          <Link href="/orders">Back to Orders</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/orders">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Order #{order.id.slice(0, 8)}</h1>
            <p className="text-muted-foreground">Created {new Date(order.created_at).toLocaleString()}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {order.status === "pending" && (
            <Button onClick={() => updateOrderStatus("accepted")}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Accept Order
            </Button>
          )}
          {order.status === "accepted" && (
            <Button onClick={() => updateOrderStatus("dispatched")}>
              <Truck className="mr-2 h-4 w-4" />
              Mark Dispatched
            </Button>
          )}
          {order.status === "dispatched" && (
            <Dialog open={qcOpen} onOpenChange={setQcOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Package className="mr-2 h-4 w-4" />
                  Record Delivery
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delivery Quality Check</DialogTitle>
                  <DialogDescription>Record the delivery condition and provide feedback</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4 py-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="qcPassed"
                      checked={qcPassed}
                      onCheckedChange={(checked) => setQcPassed(checked as boolean)}
                    />
                    <Label htmlFor="qcPassed">Quality Check Passed</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="spoilage"
                      checked={spoilageReport}
                      onCheckedChange={(checked) => setSpoilageReport(checked as boolean)}
                    />
                    <Label htmlFor="spoilage" className="text-destructive">
                      Report Spoilage Issue
                    </Label>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label>Rating</Label>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button key={star} type="button" onClick={() => setRating(star)} className="p-1">
                          <Star
                            className={`h-6 w-6 ${
                              star <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="notes">Condition Notes</Label>
                    <Textarea
                      id="notes"
                      placeholder="Any notes about the delivery condition..."
                      value={qcNotes}
                      onChange={(e) => setQcNotes(e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setQcOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={submitQualityCheck}>Submit QC</Button>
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
          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </Badge>
        <span className="text-muted-foreground">|</span>
        <span className="text-lg font-semibold">${order.total_amount?.toLocaleString() || "0"}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Supplier Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Supplier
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
              Delivery Destination
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p className="font-medium text-lg">{order.purchase_requests?.branches?.name}</p>
            <p className="text-sm text-muted-foreground">{order.purchase_requests?.branches?.address}</p>
            {order.purchase_requests?.needed_by && (
              <p className="text-sm">
                <span className="text-muted-foreground">Needed by:</span>{" "}
                {new Date(order.purchase_requests.needed_by).toLocaleString()}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Order Timeline</CardTitle>
          <CardDescription>Track the progress of this order</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                <Package className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <p className="font-medium">Order Created</p>
                <p className="text-sm text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
              </div>
            </div>
            {order.accepted_at && (
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-primary-foreground" />
                </div>
                <div>
                  <p className="font-medium">Order Accepted</p>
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
                  <p className="font-medium">Order Dispatched</p>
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
                  <p className="font-medium">Order Delivered</p>
                  <p className="text-sm text-muted-foreground">{new Date(order.delivered_at).toLocaleString()}</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delivery Details */}
      {delivery && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-4 w-4" />
              Delivery Details
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {delivery.driver_name && (
              <div>
                <p className="text-sm text-muted-foreground">Driver</p>
                <p className="font-medium">{delivery.driver_name}</p>
              </div>
            )}
            {delivery.vehicle_plate && (
              <div>
                <p className="text-sm text-muted-foreground">Vehicle</p>
                <p className="font-medium">{delivery.vehicle_plate}</p>
              </div>
            )}
            {delivery.quality_passed !== null && (
              <div>
                <p className="text-sm text-muted-foreground">Quality Check</p>
                <Badge variant={delivery.quality_passed ? "default" : "destructive"}>
                  {delivery.quality_passed ? "Passed" : "Failed"}
                </Badge>
              </div>
            )}
            {delivery.condition_notes && (
              <div className="md:col-span-2">
                <p className="text-sm text-muted-foreground">Notes</p>
                <p>{delivery.condition_notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Warning for late delivery */}
      {order.purchase_requests?.needed_by &&
        new Date(order.purchase_requests.needed_by) < new Date() &&
        order.status !== "delivered" && (
          <Card className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
            <CardContent className="flex items-center gap-3 py-4">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <p className="text-amber-700 dark:text-amber-400">
                This order is past its needed-by date. Please follow up with the supplier.
              </p>
            </CardContent>
          </Card>
        )}
    </div>
  )
}
