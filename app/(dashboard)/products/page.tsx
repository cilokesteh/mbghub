"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Box, Plus, Search, Thermometer, Loader2 } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getProducts, type GetProductsResult } from "./actions"

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const pageSize = 10

  const [data, setData] = useState<GetProductsResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const result = await getProducts(page, pageSize)
        setData(result)
      } catch (error) {
        console.error("Failed to fetch products:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [page])

  const products = data?.products || []
  const count = data?.count || 0
  const totalPages = count ? Math.ceil(count / pageSize) : 1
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
          <h1 className="text-2xl font-bold text-foreground">Produk</h1>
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

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" placeholder="Cari produk..." className="pl-10" />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : products && products.length > 0 ? (
        <>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produk</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead>Ketahanan</TableHead>
                    {!shouldHideSupplierCount && <TableHead>Pemasok</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <Link href={`/products/${product.id}`} className="hover:underline">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                              <Box className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{product.name}</p>
                              {product.description && (
                                <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                              )}
                            </div>
                          </div>
                        </Link>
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} baseUrl="/products" />}
        </>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Box className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Belum ada produk</h3>
            <p className="text-muted-foreground text-center mb-4">
              {userRole === "admin" ? "Mulai dengan menambahkan produk ke katalog Anda" : "Katalog produk kosong"}
            </p>
            {userRole === "admin" && (
              <Link href="/products/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah Produk
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
