"use client"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { getStockOpnameHistory, StockOpnameSession } from "../actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Clock, FileText, Loader2, PackageOpen } from "lucide-react"
import { Pagination } from "@/components/ui/pagination"
import { useRouter } from "next/navigation"

export default function StockOpnameHistoryPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>
}) {
    const router = useRouter()
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const limit = 15

    const [history, setHistory] = useState<StockOpnameSession[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            try {
                const branchId = undefined // Fetch for all branches initially or filter by user role

                const { history, count } = await getStockOpnameHistory(branchId, page, limit)
                setHistory(history)
                setTotalCount(count)
            } catch (error) {
                console.error("Failed to fetch history:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [page])

    const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

    return (
        <div className="flex flex-col gap-6 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-foreground">Riwayat Stok Opname</h1>
                        <p className="text-muted-foreground">Catatan semua sesi pemeriksaan fisik stok.</p>
                    </div>
                </div>
                <Button asChild>
                    <Link href="/stock-opname/new">Buat Sesi Baru</Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-primary" />
                        Daftar Sesi Rekonsiliasi Stok
                    </CardTitle>
                    <CardDescription>Menampilkan {totalCount} total riwayat pencatatan.</CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : history.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                            <PackageOpen className="h-12 w-12 mb-4 opacity-20" />
                            <p>Belum ada riwayat stok yang tercatat.</p>
                        </div>
                    ) : (
                        <div className="border rounded-md">
                            <Table>
                                <TableHeader className="bg-muted/50">
                                    <TableRow>
                                        <TableHead>Tanggal Selesai</TableHead>
                                        <TableHead>Dibuat Oleh</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Catatan / Keterangan</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {history.map((session) => (
                                        <TableRow key={session.id}>
                                            <TableCell className="font-medium">
                                                {session.completed_at
                                                    ? new Date(session.completed_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
                                                    : new Date(session.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                            </TableCell>
                                            <TableCell>{session.profiles?.name || "Sistem"}</TableCell>
                                            <TableCell>
                                                <Badge variant={session.status === 'completed' ? 'default' : 'secondary'}>
                                                    {session.status === 'completed' ? 'Selesai' : session.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="max-w-[300px] truncate text-muted-foreground">
                                                {session.notes || "-"}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm" asChild>
                                                    <Link href={`/stock-opname/history/${session.id}`}>
                                                        <FileText className="h-4 w-4 mr-2" /> Detail
                                                    </Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                    {totalPages > 1 && (
                        <div className="mt-4">
                            <Pagination currentPage={page} totalPages={totalPages} baseUrl="/stock-opname/history" />
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
