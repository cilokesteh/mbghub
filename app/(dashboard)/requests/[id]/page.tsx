"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, MapPin, Calendar, User, Package, Sparkles, CheckCircle, Clock, Truck } from "lucide-react"

type PurchaseRequest = {
  id: string
  status: string
  requested_at: string
  needed_by: string | null
  notes: string | null
  total_estimated_amount: number | null
  branches: { id: string; name: string; address: string } | null
  users: { full_name: string; email: string } | null
}

type PurchaseItem = {
  id: string
  qty: number
  unit: string
  products: { id: string; name: string; sku: string; perishability_score: number } | null
  preferred_supplier_id: string | null
}

type Order = {
  id: string
  status: string
  total_amount: number
  created_at: string
  accepted_at: string | null
  dispatched_at: string | null
  delivered_at: string | null
  suppliers: { name: string } | null
}

const statusSteps = ["open", "matched", "ordered", "dispatched", "delivered", "received"]

export default function RequestDetailPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createBrowserClient()
  const [request, setRequest] = useState<PurchaseRequest | null>(null)
  const [items, setItems] = useState<PurchaseItem[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  const requestId = typeof params.id === "string" ? params.id : undefined

  useEffect(() => {
    async function fetchData() {
      if (!requestId) {
        setLoading(false)
        return
      }

      const [requestRes, itemsRes, ordersRes] = await Promise.all([
        supabase
          .from("purchase_requests")
          .select(`
            id, status, requested_at, needed_by, notes, total_estimated_amount,
            branches (id, name, address),
            users:created_by (full_name, email)
          `)
          .eq("id", requestId)
          .single(),
        supabase
          .from("purchase_items")
          .select(`
            id, qty, unit, preferred_supplier_id,
            products (id, name, sku, perishability_score)
          `)
          .eq("purchase_request_id", requestId),
        supabase
          .from("orders")
          .select(`
            id, status, total_amount, created_at, accepted_at, dispatched_at, delivered_at,
            suppliers (name)
          `)
          .eq("purchase_request_id", requestId)
          .order("created_at", { ascending: false }),
      ])

      setRequest(requestRes.data as PurchaseRequest)
      setItems((itemsRes.data as PurchaseItem[]) || [])
      setOrders((ordersRes.data as Order[]) || [])
      setLoading(false)
    }
    fetchData()
  }, [requestId, supabase])

  async function updateStatus(newStatus: string) {
    if (!requestId) return
    await supabase.from("purchase_requests").update({ status: newStatus }).eq("id", requestId)
    setRequest((prev) => (prev ? { ...prev, status: newStatus } : null))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">Loading request details...</div>
    )
  }

  if (!request) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-muted-foreground mb-4">Request not found</p>
        <Button asChild>
          <Link href="/requests">Back to Requests</Link>
        </Button>
      </div>
    )
  }

  const currentStep = statusSteps.indexOf(request.status)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/requests">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Request #{request.id.slice(0, 8)}</h1>
            <p className="text-muted-foreground">Created {new Date(request.requested_at).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {request.status === "open" && (
            <Button asChild>
              <Link href={`/requests/${requestId}/recommend`}>
                <Sparkles className="mr-2 h-4 w-4" />
                Get Recommendations
              </Link>
            </Button>
          )}
          {request.status === "delivered" && (
            <Button onClick={() => updateStatus("received")}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Mark as Received
            </Button>
          )}
        </div>
      </div>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Order Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            {statusSteps.map((step, index) => (
              <div key={step} className="flex flex-col items-center flex-1">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                    index <= currentStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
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
                <span className="text-xs mt-2 capitalize">{step}</span>
                {index < statusSteps.length - 1 && (
                  <div
                    className={`absolute h-0.5 w-full top-5 left-1/2 ${
                      index < currentStep ? "bg-primary" : "bg-muted"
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
              Branch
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
              Needed By
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">
              {request.needed_by ? new Date(request.needed_by).toLocaleString() : "No deadline specified"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Requested By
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
            Requested Items
          </CardTitle>
          <CardDescription>{items.length} items in this request</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Perishability</TableHead>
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
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {orders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-4 w-4" />
              Orders
            </CardTitle>
            <CardDescription>Orders created from this request</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}...</TableCell>
                    <TableCell>{order.suppliers?.name}</TableCell>
                    <TableCell>${order.total_amount?.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/orders/${order.id}`}>View</Link>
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
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{request.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
