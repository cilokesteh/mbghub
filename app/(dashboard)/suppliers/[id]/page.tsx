import { createClient } from "@/lib/supabase/server"
import { notFound, redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  ArrowLeft,
  Truck,
  MapPin,
  Phone,
  Mail,
  Star,
  Clock,
  Edit,
  Package,
  TrendingUp,
  AlertTriangle,
} from "lucide-react"
import Link from "next/link"

export default async function SupplierDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: supplier } = await supabase.from("suppliers").select("*").eq("id", id).single()

  if (!supplier) {
    notFound()
  }

  // Ownership check
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

  // Fetch supplier products with product details
  const { data: supplierProducts } = await supabase
    .from("supplier_products")
    .select(`
      *,
      product:products(*)
    `)
    .eq("supplier_id", id)
    .order("created_at", { ascending: false })

  // Fetch recent orders
  const { data: recentOrders, count: orderCount } = await supabase
    .from("orders")
    .select(
      `
      *,
      branch:branches(name)
    `,
      { count: "exact" },
    )
    .eq("supplier_id", id)
    .order("created_at", { ascending: false })
    .limit(5)

  // Fetch reviews
  const { data: reviews, count: reviewCount } = await supabase
    .from("reviews")
    .select(
      `
      *,
      branch:branches(name)
    `,
      { count: "exact" },
    )
    .eq("supplier_id", id)
    .order("created_at", { ascending: false })
    .limit(5)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {(profile?.role === "supplier") ? null : (
            <Link href="/suppliers">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
          )}
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">{supplier.name}</h1>
              <Badge variant={supplier.is_active ? "default" : "secondary"}>
                {supplier.is_active ? "Aktif" : "Tidak Aktif"}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {supplier.city}, {supplier.province}
            </p>
          </div>
        </div>
        <Link href={`/suppliers/${id}/edit`}>
          <Button variant="outline">
            <Edit className="mr-2 h-4 w-4" />
            Ubah Pemasok
          </Button>
        </Link>
      </div>

      {/* Performance Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Peringkat</CardTitle>
            <Star className="h-5 w-5 text-warning fill-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{supplier.rating?.toFixed(1) || "N/A"}</div>
            <p className="text-xs text-muted-foreground">{reviewCount || 0} ulasan</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tingkat Ketepatan Waktu</CardTitle>
            <TrendingUp className="h-5 w-5 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{supplier.on_time_rate?.toFixed(0) || 0}%</div>
            <p className="text-xs text-muted-foreground">{orderCount || 0} total pesanan</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tingkat Kerusakan</CardTitle>
            <AlertTriangle className="h-5 w-5 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{supplier.spoilage_rate?.toFixed(1) || 0}%</div>
            <p className="text-xs text-muted-foreground">insiden dilaporkan</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Produk</CardTitle>
            <Package className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{supplierProducts?.length || 0}</div>
            <p className="text-xs text-muted-foreground">barang ditawarkan</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Supplier Details */}
        <Card>
          <CardHeader>
            <CardTitle>Detail Pemasok</CardTitle>
            <CardDescription>Informasi kontak dan pengiriman</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <Truck className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium">{supplier.contact_name || "Kontak"}</p>
                <p className="text-sm text-muted-foreground">{supplier.name}</p>
              </div>
            </div>
            {supplier.address && (
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Alamat</p>
                  <p className="text-sm text-muted-foreground">{supplier.address}</p>
                  <p className="text-sm text-muted-foreground">
                    {supplier.city}, {supplier.province}
                  </p>
                </div>
              </div>
            )}
            {supplier.contact_phone && (
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Telepon</p>
                  <p className="text-sm text-muted-foreground">{supplier.contact_phone}</p>
                </div>
              </div>
            )}
            {supplier.email && (
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Email</p>
                  <p className="text-sm text-muted-foreground">{supplier.email}</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium">Radius Pengiriman</p>
                <p className="text-sm text-muted-foreground">
                  {(supplier.delivery_radius_meters / 1000).toFixed(0)} km
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Reviews */}
        <Card>
          <CardHeader>
            <CardTitle>Ulasan Terbaru</CardTitle>
            <CardDescription>Umpan balik terbaru dari cabang</CardDescription>
          </CardHeader>
          <CardContent>
            {reviews && reviews.length > 0 ? (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review.id} className="border-b border-border pb-4 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">{review.branch?.name}</span>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${i < review.rating ? "text-warning fill-warning" : "text-muted-foreground"}`}
                          />
                        ))}
                      </div>
                    </div>
                    {review.comment && <p className="text-sm text-muted-foreground">{review.comment}</p>}
                    <div className="flex items-center gap-2 mt-2">
                      {review.on_time && (
                        <Badge variant="secondary" className="text-xs">
                          Tepat Waktu
                        </Badge>
                      )}
                      {review.spoilage_report && (
                        <Badge variant="destructive" className="text-xs">
                          Barang Rusak
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <Star className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Belum ada ulasan</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Product Catalog */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Katalog Produk</CardTitle>
            <CardDescription>Produk yang ditawarkan oleh pemasok ini</CardDescription>
          </div>
          <Link href={`/suppliers/${id}/products`}>
            <Button variant="outline" size="sm">
              Kelola Produk
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {supplierProducts && supplierProducts.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produk</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Harga</TableHead>
                  <TableHead>Waktu Tunggu</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {supplierProducts.map((sp) => (
                  <TableRow key={sp.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{sp.product?.name}</p>
                        <p className="text-xs text-muted-foreground">{sp.product?.sku}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{sp.product?.category || "N/A"}</Badge>
                    </TableCell>
                    <TableCell>
                      {formatCurrency(sp.price)}/{sp.product?.unit}
                    </TableCell>
                    <TableCell>{sp.lead_time_hours}h</TableCell>
                    <TableCell>
                      <Badge variant={sp.available ? "default" : "secondary"}>
                        {sp.available ? "Tersedia" : "Tidak Tersedia"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-6">
              <Package className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Belum ada produk ditambahkan</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
