import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Truck, Plus, MapPin, Phone, Star, Package, TrendingUp } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"

export default async function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const supabase = await createClient()
  const params = await searchParams
  const page = Number(params.page) || 1
  const limit = 9 // 9 items per page for grid layout (3x3)
  const from = (page - 1) * limit
  const to = from + limit - 1

  const { data: suppliers, count } = await supabase
    .from("suppliers")
    .select(
      `
      *,
      supplier_products:supplier_products(count)
    `,
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to)

  const totalPages = count ? Math.ceil(count / limit) : 1

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pemasok</h1>
          <p className="text-muted-foreground">Kelola jaringan pemasok dan penawaran mereka</p>
        </div>
        <Link href="/suppliers/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Pemasok
          </Button>
        </Link>
      </div>

      {/* Search and filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Input type="search" placeholder="Cari pemasok..." className="pl-10" />
        </div>
      </div>

      {suppliers && suppliers.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {suppliers.map((supplier) => (
              <Link key={supplier.id} href={`/suppliers/${supplier.id}`}>
                <Card className="hover:bg-card/80 transition-colors cursor-pointer h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                          <Truck className="h-5 w-5 text-success" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{supplier.name}</CardTitle>
                          <CardDescription>
                            {supplier.city}, {supplier.province}
                          </CardDescription>
                        </div>
                      </div>
                      <Badge variant={supplier.is_active ? "default" : "secondary"}>
                        {supplier.is_active ? "Aktif" : "Tidak Aktif"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Rating and performance */}
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 text-warning fill-warning" />
                        <span className="text-sm font-medium">{supplier.rating?.toFixed(1) || "N/A"}</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <TrendingUp className="h-4 w-4" />
                        <span>{supplier.on_time_rate?.toFixed(0) || 0}% tepat waktu</span>
                      </div>
                    </div>

                    {/* Contact */}
                    {supplier.contact_phone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="h-4 w-4 shrink-0" />
                        <span>{supplier.contact_phone}</span>
                      </div>
                    )}

                    {/* Delivery info */}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span>{(supplier.delivery_radius_meters / 1000).toFixed(0)} km radius pengiriman</span>
                    </div>

                    {/* Product count */}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2 border-t border-border">
                      <Package className="h-4 w-4 shrink-0" />
                      <span>{supplier.supplier_products?.[0]?.count || 0} produk</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} baseUrl="/suppliers" />}
        </>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Truck className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Belum ada pemasok</h3>
            <p className="text-muted-foreground text-center mb-4">Mulai dengan menambahkan pemasok pertama Anda</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

