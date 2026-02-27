"use client"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { getAssets, getAssetStats } from "./actions"
import { Asset } from "@/lib/types/database"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Plus, Laptop, Wrench, ShieldAlert, Loader2, IndianRupee } from "lucide-react"
import { Pagination } from "@/components/ui/pagination"
import { useRouter } from "next/navigation"

export default function AssetsDashboard({
    searchParams,
}: {
    searchParams: Promise<{ page?: string; search?: string }>
}) {
    const router = useRouter()
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const searchQuery = resolvedParams?.search || ""
    const limit = 10

    const [assets, setAssets] = useState<Asset[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [stats, setStats] = useState({ totalAssets: 0, totalValue: 0, activeValue: 0, activeQuantity: 0, maintenanceQuantity: 0 })
    const [loading, setLoading] = useState(true)
    const [searchInput, setSearchInput] = useState(searchQuery)

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            try {
                const branchId = "" // Fetch for the current user's branch in a real app

                const [assetsResult, statsResult] = await Promise.all([
                    getAssets(undefined, page, limit, searchQuery), // Pass undefined for branchId to get all for now (Admin view)
                    getAssetStats()
                ])

                setAssets(assetsResult.items)
                setTotalCount(assetsResult.count)
                setStats(statsResult)
            } catch (error) {
                console.error("Failed to fetch asset data:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [page, searchQuery])

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault()
        router.push(`/assets?search=${encodeURIComponent(searchInput)}`)
    }

    const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Asset Management</h1>
                    <p className="text-muted-foreground">Kelola aset tetap, depresiasi, dan pelacakan barang (SPPG).</p>
                </div>
                <Button asChild className="shrink-0 gap-2">
                    <Link href="/assets/new">
                        <Plus className="h-4 w-4" />
                        Tambah Aset
                    </Link>
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Aset Aktif</CardTitle>
                        <Laptop className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.activeQuantity}</div>
                        <p className="text-xs text-muted-foreground mt-1">Dari {stats.totalAssets} registrasi aset</p>
                    </CardContent>
                </Card>
                <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-900/10">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-amber-800 dark:text-amber-400">Sedang Maintenance</CardTitle>
                        <Wrench className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-amber-900 dark:text-amber-300">{stats.maintenanceQuantity}</div>
                        <p className="text-xs text-amber-700 dark:text-amber-500 mt-1">Aset dalam perbaikan</p>
                    </CardContent>
                </Card>
                <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-900/10">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-blue-800 dark:text-blue-400">Estimasi Nilai Aktif</CardTitle>
                        <IndianRupee className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-900 dark:text-blue-300">{formatCurrency(stats.activeValue)}</div>
                        <p className="text-xs text-blue-700 dark:text-blue-500 mt-1">Dari total {formatCurrency(stats.totalValue)}</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle>Daftar Aset</CardTitle>
                            <CardDescription>Semua aset yang diregristrasi di sistem</CardDescription>
                        </div>
                        <form onSubmit={handleSearch} className="relative w-full sm:w-[300px]">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cari nama atau No. Aset..."
                                className="pl-8"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                            />
                        </form>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : assets.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                            <ShieldAlert className="h-12 w-12 mb-4" />
                            <p>Tidak ada aset ditemukan</p>
                        </div>
                    ) : (
                        <div className="border rounded-md">
                            <Table>
                                <TableHeader className="bg-muted/50">
                                    <TableRow>
                                        <TableHead>No. Aset</TableHead>
                                        <TableHead>Nama Aset</TableHead>
                                        <TableHead>Lokasi</TableHead>
                                        <TableHead className="text-right">Qty Aktif</TableHead>
                                        <TableHead className="text-right">Harga Beli</TableHead>
                                        <TableHead>Tgl Pembelian</TableHead>
                                        <TableHead></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {assets.map((asset) => {
                                        const activeQty = asset.quantity - asset.quantity_lost - asset.quantity_disposed - asset.quantity_retired - asset.quantity_maintenance
                                        return (
                                            <TableRow key={asset.id}>
                                                <TableCell className="font-mono text-xs">{asset.asset_number}</TableCell>
                                                <TableCell className="font-medium">{asset.name}</TableCell>
                                                <TableCell>{asset.location || "-"}</TableCell>
                                                <TableCell className="text-right">
                                                    <Badge variant={activeQty > 0 ? "outline" : "destructive"}>
                                                        {activeQty} / {asset.quantity}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">{formatCurrency(asset.purchase_price)}</TableCell>
                                                <TableCell className="text-xs text-muted-foreground">{new Date(asset.purchase_date).toLocaleDateString('id-ID')}</TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="ghost" size="sm" asChild>
                                                        <Link href={`/assets/${asset.id}`}>Detail</Link>
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                    {totalPages > 1 && (
                        <div className="mt-4">
                            <Pagination currentPage={page} totalPages={totalPages} baseUrl={`/assets${searchQuery ? `?search=${searchQuery}` : ""}`} />
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
