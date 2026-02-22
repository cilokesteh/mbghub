"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Search, Star, Loader2, ClipboardList, Building2, TrendingUp, ShieldCheck } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getSuppliers, getSupplierStats, type GetSuppliersResult } from "./actions"

export default function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 10

  const [data, setData] = useState<GetSuppliersResult | null>(null)
  const [stats, setStats] = useState({ total: 0, active: 0, topRated: 0, reliable: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const [result, statsResult] = await Promise.all([
          getSuppliers(page, limit),
          getSupplierStats()
        ])
        setData(result)
        setStats(statsResult)
      } catch (error) {
        console.error("Failed to fetch suppliers:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [page])

  const suppliers = data?.suppliers || []
  const filteredSuppliers = suppliers.filter((s) =>
    s?.name?.toLowerCase().includes(search.toLowerCase()) ||
    s?.city?.toLowerCase().includes(search.toLowerCase()) ||
    s?.province?.toLowerCase().includes(search.toLowerCase())
  )

  const count = data?.count || 0
  const totalPages = count ? Math.ceil(count / limit) : 1

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Pemasok</h1>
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

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Pemasok</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pemasok Aktif</CardTitle>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Rating Tinggi (≥ 4.5)</CardTitle>
            <Star className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.topRated}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Sangat Andal (Tepat Waktu ≥ 90%)</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.reliable}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Semua Pemasok</CardTitle>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cari pemasok..."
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
          ) : filteredSuppliers && filteredSuppliers.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Pemasok</TableHead>
                    <TableHead>Lokasi</TableHead>
                    <TableHead>Kontak</TableHead>
                    <TableHead>Performa</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSuppliers.map((supplier) => (
                    <TableRow key={supplier.id}>
                      <TableCell className="font-medium text-base">
                        {supplier.name}
                        <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <span>{supplier.supplier_products?.[0]?.count || 0} produk tersedia</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>{supplier.city}</div>
                        <div className="text-xs text-muted-foreground">{supplier.province}</div>
                      </TableCell>
                      <TableCell>{supplier.contact_phone || "—"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1 text-sm bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-md">
                            <Star className="h-3 w-3 fill-current" />
                            <span>{supplier.rating?.toFixed(1) || "N/A"}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {supplier.on_time_rate?.toFixed(0) || 0}% Tepat Waktu
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={supplier.is_active ? "default" : "secondary"}>
                          {supplier.is_active ? "Aktif" : "Tidak Aktif"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" title="Detail" asChild>
                          <Link href={`/suppliers/${supplier.id}`}>
                            <ClipboardList className="h-4 w-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="mt-4">
                  <Pagination currentPage={page} totalPages={totalPages} baseUrl="/suppliers" />
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Building2 className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
              <h3 className="text-lg font-medium mb-2">Tidak ada pemasok ditemukan</h3>
              <p className="text-muted-foreground mb-4">
                {(data?.userRole === "admin" || data?.userRole === "supplier")
                  ? "Coba sesuaikan pencarian Anda atau tambahkan pemasok baru."
                  : "Daftar pemasok kosong atau tidak sesuai dengan pencarian Anda."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
