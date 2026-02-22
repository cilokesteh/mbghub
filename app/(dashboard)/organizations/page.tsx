"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Building2, Plus, Search, Loader2, ClipboardList, MapPin, Users, School } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getOrganizations, getOrganizationStats, type GetOrganizationsResult } from "./actions"

export default function OrganizationsPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>
}) {
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const limit = 10

    const [data, setData] = useState<GetOrganizationsResult | null>(null)
    const [stats, setStats] = useState({ total: 0, active: 0, totalBranches: 0, totalSchools: 0, totalStudents: 0 })
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            try {
                const [result, statsResult] = await Promise.all([
                    getOrganizations(page, limit),
                    getOrganizationStats()
                ])
                setData(result)
                setStats(statsResult)
            } catch (error) {
                console.error("Failed to fetch organizations:", error)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [page])

    const organizations = data?.organizations || []
    const filteredOrganizations = organizations.filter((org) =>
        org?.name?.toLowerCase().includes(search.toLowerCase()) ||
        org?.city?.toLowerCase().includes(search.toLowerCase()) ||
        org?.province?.toLowerCase().includes(search.toLowerCase())
    )

    const count = data?.count || 0
    const totalPages = count ? Math.ceil(count / limit) : 1
    const currentUserRole = data?.currentUserRole

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Yayasan</h1>
                    <p className="text-muted-foreground">Kelola data yayasan dan monitoring jaringan</p>
                </div>
                {currentUserRole === "admin" && (
                    <Link href="/organizations/new">
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            Tambah Yayasan
                        </Button>
                    </Link>
                )}
            </div>

            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Yayasan</CardTitle>
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total SPPG (Cabang)</CardTitle>
                        <Building2 className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalBranches}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Sekolah</CardTitle>
                        <School className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalSchools}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Siswa Dilayani</CardTitle>
                        <Users className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalStudents}</div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <CardTitle>Semua Yayasan</CardTitle>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cari yayasan..."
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
                    ) : filteredOrganizations && filteredOrganizations.length > 0 ? (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Nama Yayasan</TableHead>
                                        <TableHead>Lokasi</TableHead>
                                        <TableHead>Kontak</TableHead>
                                        <TableHead>Jumlah SPPG</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredOrganizations.map((org) => (
                                        <TableRow key={org.id}>
                                            <TableCell className="font-medium text-base">
                                                {org.name}
                                            </TableCell>
                                            <TableCell>
                                                <div>{org.city || "—"}</div>
                                                <div className="text-xs text-muted-foreground w-48 truncate" title={org.address || ""}>
                                                    {org.address || ""}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div>{org.contact_phone || "—"}</div>
                                                <div className="text-xs text-muted-foreground">{org.email || ""}</div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1.5">
                                                    <Building2 className="h-4 w-4 text-muted-foreground" />
                                                    <span>{org.branches?.[0]?.count || 0} cabang</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={org.is_active ? "default" : "secondary"}>
                                                    {org.is_active ? "Aktif" : "Tidak Aktif"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Button variant="ghost" size="sm" title="Detail" asChild>
                                                    <Link href={`/organizations/${org.id}`}>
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
                                    <Pagination currentPage={page} totalPages={totalPages} baseUrl="/organizations" />
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Building2 className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
                            <h3 className="text-lg font-medium mb-2">Tidak ada yayasan ditemukan</h3>
                            <p className="text-muted-foreground mb-4">
                                Coba sesuaikan pencarian Anda atau tambahkan yayasan baru.
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}

