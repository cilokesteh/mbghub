"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Box, Plus, Search, Thermometer, Loader2, Tags, ClipboardList } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getProducts, getProductStats, type GetProductsResult } from "./actions"

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 10

  const [data, setData] = useState<GetProductsResult | null>(null)
  const [stats, setStats] = useState({ total: 0, totalCategories: 0, highRisk: 0, lowRisk: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const [result, statsResult] = await Promise.all([
          getProducts(page, limit),
          getProductStats()
        ])
        setData(result)
        setStats(statsResult)
      } catch (error) {
        console.error("Failed to fetch products:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [page])

  const products = data?.products || []
  const filteredProducts = products.filter((p) =>
    p?.name?.toLowerCase().includes(search.toLowerCase()) ||
    p?.sku?.toLowerCase().includes(search.toLowerCase()) ||
    p?.category?.toLowerCase().includes(search.toLowerCase())
  )

  const count = data?.count || 0
  const totalPages = count ? Math.ceil(count / limit) : 1
  const userRole = data?.userRole || ""
  const shouldHideSupplierCount = ["branch", "central_supervisor", "regional_supervisor"].includes(userRole)

  const getPerishabilityColor = (score: number | null) => {
    if (!score) return "bg-muted text-muted-foreground"
    if (score >= 8) return "bg-destructive/10 text-destructive"
    if (score >= 5) return "bg-warning/10 text-warning"
    return "bg-success/10 text-success"
  }

  const getPerishabilityLabel = (score: number | null) => {
    if (!score) return "N/A"
    if (score >= 8) return "Tinggi"
    if (score >= 5) return "Sedang"
    return "Rendah"
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Produk</h1>
          <p className="text-muted-foreground">Kelola katalog produk Anda</p>
        </div>
        {userRole === "admin" && (
          <Link href="/products/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Tambah Produk
            </Button>
          </Link>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Produk</CardTitle>
            <Box className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Kategori</CardTitle>
            <Tags className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCategories}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Risiko Tinggi</CardTitle>
            <Thermometer className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.highRisk}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Risiko Rendah</CardTitle>
            <Thermometer className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.lowRisk}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Semua Produk</CardTitle>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Cari produk..."
                className="pl-8 w-[250px]"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredProducts && filteredProducts.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produk</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead>Ketahanan</TableHead>
                    {!shouldHideSupplierCount && <TableHead>Pemasok</TableHead>}
                    {userRole === "admin" && <TableHead>Aksi</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                            <Box className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-base">{product.name}</p>
                            {product.description && (
                              <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded">{product.sku || "N/A"}</code>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{product.category || "N/A"}</Badge>
                      </TableCell>
                      <TableCell>{product.unit}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Thermometer className="h-4 w-4 text-muted-foreground" />
                          <Badge className={getPerishabilityColor(product.perishability_score)}>
                            {getPerishabilityLabel(product.perishability_score)}
                            {product.perishability_score && ` (${product.perishability_score}/10)`}
                          </Badge>
                        </div>
                      </TableCell>
                      {!shouldHideSupplierCount && (
                        <TableCell>
                          <span className="text-muted-foreground">
                            {product.supplier_products?.[0]?.count || 0} pemasok
                          </span>
                        </TableCell>
                      )}
                      {userRole === "admin" && (
                        <TableCell>
                          <Button variant="ghost" size="sm" title="Detail" asChild>
                            <Link href={`/products/${product.id}`}>
                              <ClipboardList className="h-4 w-4" />
                            </Link>
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="mt-4">
                  <Pagination currentPage={page} totalPages={totalPages} baseUrl="/products" />
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Box className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
              <h3 className="text-lg font-medium mb-2">Tidak ada produk ditemukan</h3>
              <p className="text-muted-foreground mb-4">
                {userRole === "admin"
                  ? "Coba sesuaikan pencarian Anda atau tambahkan produk baru."
                  : "Daftar produk kosong atau tidak sesuai dengan pencarian Anda."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

