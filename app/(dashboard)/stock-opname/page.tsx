"use client"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { getInventoryStats, getInventory, InventoryItem } from "./actions"
import { getStockOpnameHistory, StockOpnameSession } from "./history/actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, PackageOpen, AlertTriangle, AlertCircle, Plus, Clock, FileText, Loader2 } from "lucide-react"
import { Pagination } from "@/components/ui/pagination"
import { useRouter } from "next/navigation"

export default function StockOpnameDashboard({
    searchParams,
}: {
    searchParams: Promise<{ page?: string; search?: string }>
}) {
    const router = useRouter()
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const searchQuery = resolvedParams?.search || ""
    const limit = 10

    const [inventory, setInventory] = useState<InventoryItem[]>([])
    const [history, setHistory] = useState<StockOpnameSession[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [stats, setStats] = useState({ totalItems: 0, lowStockAlerts: 0, outOfStock: 0 })
    const [loading, setLoading] = useState(true)
    const [searchInput, setSearchInput] = useState(searchQuery)

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            try {
                const branchId = "" // Get from session/context realistically

                const [inventoryResult, statsResult, historyResult] = await Promise.all([
                    getInventory(undefined, page, limit, searchQuery), // Pass undefined for branchId to get all for now (Admin view)
                    getInventoryStats(),
                    getStockOpnameHistory(undefined, 1, 5) // Fetch top 5 recent 
                ])

                setInventory(inventoryResult.items)
                setTotalCount(inventoryResult.count)
                setStats(statsResult)
                setHistory(historyResult.history)
            } catch (error) {
                console.error("Failed to fetch dashboard data:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [page, searchQuery])

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault()
        router.push(`/stock-opname?search=${encodeURIComponent(searchInput)}`)
    }

    const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Inventaris & Stok Opname</h1>
                    <p className="text-muted-foreground">Kelola persediaan barang dan lakukan pencatatan stok rutin.</p>
                </div>
                <Button asChild className="shrink-0 gap-2">
                    <Link href="/stock-opname/new">
                        <Plus className="h-4 w-4" />
                        Catat Stok
                    </Link>
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Item Unik</CardTitle>
                        <PackageOpen className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalItems}</div>
                        <p className="text-xs text-muted-foreground mt-1">Jenis barang dalam inventaris</p>
                    </CardContent>
                </Card>
                <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-900/10">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-amber-800 dark:text-amber-400">Peringatan Stok Menipis</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-amber-900 dark:text-amber-300">{stats.lowStockAlerts}</div>
                        <p className="text-xs text-amber-700 dark:text-amber-500 mt-1">Item hampir habis (&lt; 10)</p>
                    </CardContent>
                </Card>
                <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-900/10">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-red-800 dark:text-red-400">Stok Habis</CardTitle>
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-900 dark:text-red-300">{stats.outOfStock}</div>
                        <p className="text-xs text-red-700 dark:text-red-500 mt-1">Item kosong (0) dan perlu reorder</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
                <Card className="md:col-span-2 lg:col-span-3">
                    <CardHeader>
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle>Stok Saat Ini (Sistem)</CardTitle>
                                <CardDescription>Daftar lengkap inventaris per cabang</CardDescription>
                            </div>
                            <form onSubmit={handleSearch} className="relative w-full sm:w-[250px]">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Cari barang atau SKU..."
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
                        ) : inventory.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                                <PackageOpen className="h-12 w-12 mb-4" />
                                <p>Tidak ada stok barang ditemukan</p>
                            </div>
                        ) : (
                            <div className="border rounded-md">
                                <Table>
                                    <TableHeader className="bg-muted/50">
                                        <TableRow>
                                            <TableHead>Produk</TableHead>
                                            <TableHead>Kategori</TableHead>
                                            <TableHead>SKU</TableHead>
                                            <TableHead className="text-right">Kuantitas</TableHead>
                                            <TableHead>Satuan</TableHead>
                                            <TableHead>Pembaruan Terakhir</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {inventory.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="font-medium">{item.products?.name || "Unknown"}</TableCell>
                                                <TableCell>{item.products?.category || "-"}</TableCell>
                                                <TableCell className="font-mono text-xs">{item.products?.sku || "-"}</TableCell>
                                                <TableCell className="text-right font-semibold">
                                                    {/* Highlight low stock */}
                                                    <span className={
                                                        item.qty <= 0 ? "text-red-600 dark:text-red-400"
                                                            : item.qty < 10 ? "text-amber-600 dark:text-amber-400"
                                                                : ""
                                                    }>
                                                        {item.qty}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">{item.products?.unit || "-"}</TableCell>
                                                <TableCell className="text-xs text-muted-foreground">{new Date(item.last_updated).toLocaleString('id-ID')}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                        {totalPages > 1 && (
                            <div className="mt-4">
                                <Pagination currentPage={page} totalPages={totalPages} baseUrl={`/stock-opname${searchQuery ? `?search=${searchQuery}` : ""}`} />
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="md:col-span-1 border-primary/20 bg-primary/5">
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Clock className="w-5 h-5 text-primary" />
                            Riwayat Stok
                        </CardTitle>
                        <CardDescription>Aktivitas pencatatan terakhir</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {history.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                                <FileText className="h-8 w-8 mb-2 opacity-20" />
                                <p className="text-sm">Belum ada riwayat</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {history.map(session => (
                                    <div key={session.id} className="flex flex-col gap-1 border-b pb-3 last:border-0 last:pb-0">
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-sm">
                                                {new Date(session.created_at).toLocaleDateString('id-ID', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </span>
                                            <Badge variant={session.status === 'completed' ? 'default' : 'secondary'} className="text-[10px] px-1 py-0 h-4">
                                                {session.status === 'completed' ? 'Selesai' : session.status}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground">Oleh: {session.profiles?.name || 'Sistem'}</p>
                                        {session.notes && <p className="text-xs italic truncate">"{session.notes}"</p>}
                                    </div>
                                ))}
                                <Button variant="outline" size="sm" className="w-full mt-2" asChild>
                                    <Link href="/stock-opname/history">Lihat Semua Riwayat</Link>
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

        </div>
    )
}
