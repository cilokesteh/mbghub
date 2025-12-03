"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  ArrowLeft,
  MapPin,
  Clock,
  Star,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  DollarSign,
  Package,
  Truck,
  Sparkles,
} from "lucide-react"

type PurchaseRequest = {
  id: string
  branch_id: string
  needed_by: string | null
  branches: { name: string } | null
}

type PurchaseItem = {
  product_id: string
  products: { name: string } | null
}

type Recommendation = {
  supplier_id: string
  supplier_name: string
  address?: string
  city?: string
  distance_km: string | null
  distance_meters: number | null
  avg_price: number
  avg_lead_time_hours: number
  products_available: number
  products_requested: number
  rating: number
  reliability_score: number
  total_score: number
  can_meet_deadline: boolean
  estimated_delivery_hours: number
  performance: {
    total_orders: number
    on_time_rate: string | null
    spoilage_rate: string | null
  }
  products: Array<{
    price: number
    lead_time_hours: number
    products: { name: string; sku: string; perishability_score: number } | null
  }>
}

export default function RecommendationsPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createBrowserClient()
  const requestId = params.id as string

  const [request, setRequest] = useState<PurchaseRequest | null>(null)
  const [items, setItems] = useState<PurchaseItem[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedSupplier, setSelectedSupplier] = useState<Recommendation | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    async function fetchData() {
      // Fetch request details
      const { data: requestData } = await supabase
        .from("purchase_requests")
        .select("id, branch_id, needed_by, branches (name)")
        .eq("id", requestId)
        .single()

      if (!requestData) {
        setError("Request not found")
        setLoading(false)
        return
      }

      setRequest(requestData as PurchaseRequest)

      // Fetch items
      const { data: itemsData } = await supabase
        .from("purchase_items")
        .select("product_id, products (name)")
        .eq("purchase_request_id", requestId)

      setItems((itemsData as PurchaseItem[]) || [])

      // Get recommendations
      const productIds = (itemsData || []).map((i: PurchaseItem) => i.product_id)

      try {
        const response = await fetch("/api/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            branchId: requestData.branch_id,
            productIds,
            neededBy: requestData.needed_by,
            limit: 10,
          }),
        })

        const data = await response.json()

        if (data.error) {
          setError(data.error)
        } else {
          setRecommendations(data.recommendations || [])
        }
      } catch {
        setError("Failed to fetch recommendations")
      }

      setLoading(false)
    }

    fetchData()
  }, [requestId, supabase])

  async function createOrder(supplier: Recommendation) {
    setCreating(true)

    // Calculate total amount from supplier's products
    const totalAmount = supplier.products.reduce((sum, p) => sum + (p.price || 0), 0)

    // Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        purchase_request_id: requestId,
        supplier_id: supplier.supplier_id,
        status: "pending",
        total_amount: totalAmount,
      })
      .select("id")
      .single()

    if (orderError || !order) {
      console.error("Error creating order:", orderError)
      setCreating(false)
      return
    }

    // Update purchase request status
    await supabase.from("purchase_requests").update({ status: "ordered" }).eq("id", requestId)

    // Create notification for supplier
    const { data: supplierUsers } = await supabase
      .from("supplier_users")
      .select("user_id")
      .eq("supplier_id", supplier.supplier_id)

    if (supplierUsers && supplierUsers.length > 0) {
      await supabase.from("notifications").insert(
        supplierUsers.map((su) => ({
          user_id: su.user_id,
          type: "new_order",
          title: "New Order Received",
          message: `You have a new order #${order.id.slice(0, 8)} waiting for confirmation.`,
          data: { order_id: order.id },
        })),
      )
    }

    setCreating(false)
    setConfirmOpen(false)
    router.push(`/orders/${order.id}`)
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/requests/${requestId}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <p className="text-destructive mb-4">{error}</p>
        <Button asChild>
          <Link href={`/requests/${requestId}`}>Back to Request</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/requests/${requestId}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Sparkles className="h-7 w-7 text-primary" />
              Supplier Recommendations
            </h1>
            <p className="text-muted-foreground">
              For {request?.branches?.name} - {items.length} items requested
            </p>
          </div>
        </div>
      </div>

      {/* Requested Items Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Requested Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {items.map((item) => (
              <Badge key={item.product_id} variant="secondary">
                {item.products?.name}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      {recommendations.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              No suppliers found that can fulfill this request.
              <br />
              Try adjusting the needed-by date or requested items.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((rec, index) => (
            <Card
              key={rec.supplier_id}
              className={`relative overflow-hidden transition-all hover:shadow-lg cursor-pointer ${
                index === 0 ? "ring-2 ring-primary" : ""
              }`}
              onClick={() => {
                setSelectedSupplier(rec)
                setConfirmOpen(true)
              }}
            >
              {index === 0 && (
                <div className="absolute top-0 right-0 bg-primary text-primary-foreground px-3 py-1 text-xs font-medium rounded-bl-lg">
                  Top Pick
                </div>
              )}
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{rec.supplier_name}</CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3" />
                      {rec.distance_km ? `${rec.distance_km} km away` : rec.city || "Location N/A"}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500">
                    <Star className="h-4 w-4 fill-current" />
                    <span className="font-medium">{rec.rating?.toFixed(1) || "N/A"}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {/* Score Bar */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Match Score</span>
                    <span className="font-medium">{(rec.total_score * 100).toFixed(0)}%</span>
                  </div>
                  <Progress value={rec.total_score * 100} className="h-2" />
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Lead Time</p>
                      <p className="text-sm font-medium">{rec.avg_lead_time_hours}h</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Avg Price</p>
                      <p className="text-sm font-medium">${rec.avg_price?.toFixed(2)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Reliability</p>
                      <p className="text-sm font-medium">
                        {rec.performance.on_time_rate ? `${rec.performance.on_time_rate}%` : "N/A"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Coverage</p>
                      <p className="text-sm font-medium">
                        {rec.products_available}/{rec.products_requested} items
                      </p>
                    </div>
                  </div>
                </div>

                {/* Deadline Badge */}
                <div className="pt-2 border-t">
                  {rec.can_meet_deadline ? (
                    <Badge variant="default" className="w-full justify-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Can meet deadline
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="w-full justify-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      May not meet deadline
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Confirm Order Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Order with {selectedSupplier?.supplier_name}?</DialogTitle>
            <DialogDescription>This will create a new order and notify the supplier.</DialogDescription>
          </DialogHeader>

          {selectedSupplier && (
            <div className="flex flex-col gap-4 py-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Distance</p>
                  <p className="font-medium">
                    {selectedSupplier.distance_km ? `${selectedSupplier.distance_km} km` : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Est. Delivery</p>
                  <p className="font-medium">{selectedSupplier.avg_lead_time_hours} hours</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Rating</p>
                  <p className="font-medium flex items-center gap-1">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {selectedSupplier.rating?.toFixed(1) || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">On-Time Rate</p>
                  <p className="font-medium">
                    {selectedSupplier.performance.on_time_rate
                      ? `${selectedSupplier.performance.on_time_rate}%`
                      : "N/A"}
                  </p>
                </div>
              </div>

              {selectedSupplier.products.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Available Products</p>
                  <div className="flex flex-col gap-1">
                    {selectedSupplier.products.map((p, i) => (
                      <div key={i} className="flex items-center justify-between text-sm bg-muted/50 rounded px-2 py-1">
                        <span>{p.products?.name}</span>
                        <span className="font-medium">${p.price?.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!selectedSupplier.can_meet_deadline && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                  <p className="text-sm">This supplier may not meet your requested deadline.</p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => selectedSupplier && createOrder(selectedSupplier)} disabled={creating}>
              {creating ? (
                "Creating..."
              ) : (
                <>
                  <Truck className="mr-2 h-4 w-4" />
                  Create Order
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
