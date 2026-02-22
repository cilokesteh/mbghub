"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Building2, Plus, Search, Loader2, Users, ClipboardList, MapPin } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getBranches, getBranchStats, type GetBranchesResult } from "./actions"

export default function BranchesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedParams = use(searchParams)
  // Ensure page is at least 1
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 10

  const [data, setData] = useState<GetBranchesResult | null>(null)
  const [stats, setStats] = useState({ total: 0, active: 0, totalStaff: 0, avgStaff: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const [result, statsResult] = await Promise.all([
          getBranches(page, limit),
          getBranchStats()
        ])
        setData(result)
        setStats(statsResult)
      } catch (error) {
        console.error("Failed to fetch branches:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [page])

  const branches = data?.branches || []
  const filteredBranches = branches.filter((b) =>
    b?.name?.toLowerCase().includes(search.toLowerCase()) ||
    b?.city?.toLowerCase().includes(search.toLowerCase()) ||
    b?.province?.toLowerCase().includes(search.toLowerCase())
  )

  const count = data?.count || 0
  const branchUserCounts = data?.userCounts || {}
  const totalPages = count ? Math.ceil(count / limit) : 1
  const currentUserRole = data?.currentUserRole

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">SPPG</h1>
          <p className="text-muted-foreground">Kelola lokasi restoran dan detailnya</p>
        </div>
        {currentUserRole === "admin" && (
          <Link href="/branches/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Tambah SPPG
            </Button>
          </Link>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total SPPG</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">SPPG Aktif</CardTitle>
            <Building2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Staf</CardTitle>
            <Users className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStaff}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Rata-rata Staf/SPPG</CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgStaff}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Semua SPPG</CardTitle>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cari SPPG..."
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
          ) : filteredBranches && filteredBranches.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama SPPG</TableHead>
                    <TableHead>Lokasi</TableHead>
                    <TableHead>Kontak</TableHead>
                    <TableHead>Jumlah Staf</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBranches.map((branch) => (
                    <TableRow key={branch.id}>
                      <TableCell className="font-medium text-base">
                        {branch.name}
                      </TableCell>
                      <TableCell>
                        <div>{branch.city || "—"}</div>
                        <div className="text-xs text-muted-foreground w-48 truncate" title={branch.address || ""}>
                          {branch.address || ""}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>{branch.phone || "—"}</div>
                        <div className="text-xs text-muted-foreground">{branch.email || ""}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span>{branchUserCounts[branch.id] || 0}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={branch.is_active ? "default" : "secondary"}>
                          {branch.is_active ? "Aktif" : "Tidak Aktif"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" title="Detail" asChild>
                          <Link href={`/branches/${branch.id}`}>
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
                  <Pagination currentPage={page} totalPages={totalPages} baseUrl="/branches" />
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Building2 className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
              <h3 className="text-lg font-medium mb-2">Tidak ada SPPG ditemukan</h3>
              <p className="text-muted-foreground mb-4">
                {currentUserRole === "admin"
                  ? "Coba sesuaikan pencarian Anda atau tambahkan lokasi SPPG baru."
                  : "Daftar SPPG kosong atau tidak sesuai dengan pencarian Anda."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

