import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Building2, Truck, ShoppingCart, TrendingUp, Clock, AlertTriangle, CheckCircle2, Package } from "lucide-react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"

export default async function DashboardPage() {
  const supabase = await createClient()

  // Check user and role first for redirection
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  if (profile?.role === "supplier") {
    const { data: supplierUser } = await supabase
      .from("supplier_users")
      .select("supplier_id")
      .eq("user_id", user.id)
      .single()

    if (supplierUser) {
      redirect(`/suppliers/${supplierUser.supplier_id}`)
    } else {
      redirect("/suppliers/new")
    }
  } else if (profile?.role === "branch") {
    const { data: branchUser } = await supabase
      .from("branch_users")
      .select("branch_id")
      .eq("user_id", user.id)
      .single()

    if (branchUser) {
      redirect(`/branches/${branchUser.branch_id}`)
    } else {
      redirect("/branches/new")
    }
  } else if (profile?.role === "organization") {
    const { data: organizationUser } = await supabase
      .from("organization_users") // Verified table name
      .select("organization_id")
      .eq("user_id", user.id)
      .single()

    if (organizationUser) {
      redirect(`/organizations/${organizationUser.organization_id}`)
    } else {
      redirect("/organizations/new")
    }
  } else if (profile?.role === "school") {
    const { data: schoolUser } = await supabase
      .from("school_users")
      .select("school_id")
      .eq("user_id", user.id)
      .single()

    if (schoolUser) {
      redirect(`/schools/${schoolUser.school_id}`)
    } else {
      redirect("/schools/new")
    }
  }

  // Fetch counts and stats
  const [
    { count: branchCount },
    { count: supplierCount },
    { count: pendingOrderCount },
    { count: openRequestCount },
    { data: recentOrders },
  ] = await Promise.all([
    supabase.from("branches").select("*", { count: "exact", head: true }),
    supabase.from("suppliers").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .in("status", ["pending", "accepted", "dispatched"]),
    supabase.from("purchase_requests").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase
      .from("orders")
      .select(`
      *,
      supplier:suppliers(name),
      branch:branches(name)
    `)
      .order("created_at", { ascending: false })
      .limit(5),
  ])

  const stats = [
    {
      title: "SPPG Aktif",
      value: branchCount || 0,
      icon: Building2,
      href: "/branches",
      color: "text-primary",
    },
    {
      title: "Pemasok Aktif",
      value: supplierCount || 0,
      icon: Truck,
      href: "/suppliers",
      color: "text-success",
    },
    {
      title: "Pesanan Tertunda",
      value: pendingOrderCount || 0,
      icon: ShoppingCart,
      href: "/orders",
      color: "text-warning",
    },
    {
      title: "Permintaan Terbuka",
      value: openRequestCount || 0,
      icon: Clock,
      href: "/requests",
      color: "text-chart-5",
    },
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
      case "completed":
        return "bg-success/10 text-success"
      case "dispatched":
        return "bg-primary/10 text-primary"
      case "pending":
      case "accepted":
        return "bg-warning/10 text-warning"
      case "cancelled":
      case "rejected":
        return "bg-destructive/10 text-destructive"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Selamat datang kembali, {profile?.full_name?.split(" ")[0] || "User"}
          </h1>
          <p className="text-muted-foreground">Inilah yang terjadi dengan rantai pasok Anda hari ini.</p>
        </div>
        <Link href="/requests/new">
          <Button>
            <Package className="mr-2 h-4 w-4" />
            Permintaan Baru
          </Button>
        </Link>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="hover:bg-card/80 transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Pesanan Terbaru</CardTitle>
              <CardDescription>Pesanan terbaru di seluruh SPPG</CardDescription>
            </div>
            <Link href="/orders">
              <Button variant="ghost" size="sm">
                Lihat semua
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentOrders && recentOrders.length > 0 ? (
              <div className="space-y-4">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                        <ShoppingCart className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{order.order_number || "Order"}</p>
                        <p className="text-xs text-muted-foreground">
                          {order.supplier?.name} → {order.branch?.name}
                        </p>
                      </div>
                    </div>
                    <Badge className={getStatusColor(order.status)} variant="secondary">
                      {order.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <ShoppingCart className="h-12 w-12 text-muted-foreground mb-3" />
                <p className="text-muted-foreground">Belum ada pesanan</p>
                <p className="text-sm text-muted-foreground">Buat permintaan pembelian untuk memulai</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Aksi Cepat</CardTitle>
            <CardDescription>Tugas umum dan jalan pintas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <Link href="/requests/new">
                <div className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-muted transition-colors cursor-pointer">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Package className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Buat Permintaan Pembelian</p>
                    <p className="text-xs text-muted-foreground">Minta persediaan untuk SPPG Anda</p>
                  </div>
                </div>
              </Link>
              <Link href="/suppliers">
                <div className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-muted transition-colors cursor-pointer">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                    <Truck className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Telusuri Pemasok</p>
                    <p className="text-xs text-muted-foreground">Lihat dan bandingkan pemasok yang tersedia</p>
                  </div>
                </div>
              </Link>
              <Link href="/analytics">
                <div className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-muted transition-colors cursor-pointer">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-chart-5/10">
                    <TrendingUp className="h-5 w-5 text-chart-5" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Lihat Analisis</p>
                    <p className="text-xs text-muted-foreground">Lacak kinerja dan KPI</p>
                  </div>
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Ringkasan Performa</CardTitle>
          <CardDescription>Metrik utama selama 30 hari terakhir</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex items-center gap-3 rounded-lg bg-muted p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <CheckCircle2 className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">92%</p>
                <p className="text-sm text-muted-foreground">Pengiriman Tepat Waktu</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-muted p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/10">
                <AlertTriangle className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">2.3%</p>
                <p className="text-sm text-muted-foreground">Tingkat Kerusakan</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-muted p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">4.5</p>
                <p className="text-sm text-muted-foreground">Rating Pemasok Rata-rata</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
