"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Truck, Plus, MapPin, Phone, Star, Package, TrendingUp, Loader2 } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getSuppliers, type GetSuppliersResult } from "./actions"

export default function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 9 // 9 items per page for grid layout (3x3)

  const [data, setData] = useState<GetSuppliersResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const result = await getSuppliers(page, limit)
        setData(result)
      } catch (error) {
        console.error("Failed to fetch suppliers:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [page])

  const suppliers = data?.suppliers || []
  const count = data?.count || 0
  const totalPages = count ? Math.ceil(count / limit) : 1

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pemasok</h1>
          <p className="text-muted-foreground">Kelola jaringan pemasok dan penawaran mereka</p>
        </div>
        {(data?.userRole === "admin" || data?.userRole === "supplier") && (
          <Link href="/suppliers/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Tambah Pemasok
            </Button>
          </Link>
        )}
      </div>

      {/* Search and filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Input type="search" placeholder="Cari pemasok..." className="pl-10" />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : suppliers && suppliers.length > 0 ? (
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
            <p className="text-muted-foreground text-center mb-4">
              {(data?.userRole === "admin" || data?.userRole === "supplier")
                ? "Mulai dengan menambahkan pemasok pertama Anda"
                : "Daftar pemasok kosong"}
            </p>
            {(data?.userRole === "admin" || data?.userRole === "supplier") && (
              <Link href="/suppliers/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah Pemasok
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
