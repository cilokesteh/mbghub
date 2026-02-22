"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { School, Plus, Search, Loader2, Building2, Users, ClipboardList } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getSchools, getSchoolStats, type GetSchoolsResult, type SchoolWithBranch } from "./actions"

export default function SchoolsPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>
}) {
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const limit = 10

    const [data, setData] = useState<GetSchoolsResult | null>(null)
    const [stats, setStats] = useState({ total: 0, active: 0, totalStudents: 0, avgStudents: 0 })
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            try {
                const [result, statsResult] = await Promise.all([
                    getSchools(page, limit),
                    getSchoolStats()
                ])
                setData(result)
                setStats(statsResult)
            } catch (error) {
                console.error("Failed to fetch schools:", error)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [page])

    const schools = data?.schools || []
    const filteredSchools = schools.filter((s) =>
        s?.name?.toLowerCase().includes(search.toLowerCase()) ||
        s?.city?.toLowerCase().includes(search.toLowerCase()) ||
        s?.district?.toLowerCase().includes(search.toLowerCase()) ||
        s?.branches?.name?.toLowerCase().includes(search.toLowerCase())
    )

    const count = data?.count || 0
    const totalPages = count ? Math.ceil(count / limit) : 1
    const currentUserRole = data?.currentUserRole

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Sekolah</h1>
                    <p className="text-muted-foreground">Kelola data sekolah dalam jaringan</p>
                </div>
                {currentUserRole === "admin" && (
                    <Link href="/schools/new">
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            Tambah Sekolah
                        </Button>
                    </Link>
                )}
            </div>

            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Sekolah</CardTitle>
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Sekolah Aktif</CardTitle>
                        <School className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.active}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Siswa</CardTitle>
                        <Users className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalStudents}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Rata-rata Siswa/Sekolah</CardTitle>
                        <Users className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.avgStudents}</div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <CardTitle>Semua Sekolah</CardTitle>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cari sekolah..."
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
                    ) : filteredSchools && filteredSchools.length > 0 ? (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Nama Sekolah</TableHead>
                                        <TableHead>Cabang</TableHead>
                                        <TableHead>Lokasi</TableHead>
                                        <TableHead>Jumlah Siswa</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredSchools.map((school) => (
                                        <TableRow key={school.id}>
                                            <TableCell className="font-medium text-base">
                                                {school.name}
                                            </TableCell>
                                            <TableCell>
                                                {school.branches?.name ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <Building2 className="h-3.5 w-3.5 text-primary" />
                                                        <span>{school.branches.name}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground">—</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div>{school.city || school.district || "—"}</div>
                                                <div className="text-xs text-muted-foreground w-48 truncate" title={school.address || ""}>
                                                    {school.address || ""}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1.5">
                                                    <Users className="h-4 w-4 text-muted-foreground" />
                                                    <span>{school.total_students || 0}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={school.is_active ? "default" : "secondary"}>
                                                    {school.is_active ? "Aktif" : "Tidak Aktif"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Button variant="ghost" size="sm" title="Detail" asChild>
                                                    <Link href={`/schools/${school.id}`}>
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
                                    <Pagination currentPage={page} totalPages={totalPages} baseUrl="/schools" />
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <School className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
                            <h3 className="text-lg font-medium mb-2">Tidak ada sekolah ditemukan</h3>
                            <p className="text-muted-foreground mb-4">
                                {currentUserRole === "admin"
                                    ? "Coba sesuaikan pencarian Anda atau tambahkan sekolah baru."
                                    : "Daftar sekolah kosong atau tidak sesuai dengan pencarian Anda."}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}

