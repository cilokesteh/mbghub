"use client"

import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import { getStockOpnameDetail, StockOpnameDetail } from "./actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Clock, FileText, Loader2, User, Building2 } from "lucide-react"

export default function StockOpnameDetailPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const router = useRouter()
    const resolvedParams = use(params)
    const id = resolvedParams.id

    const [detail, setDetail] = useState<StockOpnameDetail | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchDetail() {
            setLoading(true)
            try {
                const data = await getStockOpnameDetail(id)
                setDetail(data)
            } catch (error) {
                console.error("Failed to fetch detail:", error)
            } finally {
                setLoading(false)
            }
        }
        if (id) fetchDetail()
    }, [id])

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (!detail) {
        return (
            <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
                <FileText className="h-12 w-12 text-muted-foreground opacity-20" />
                <h2 className="text-xl font-bold">Data Tidak Ditemukan</h2>
                <p className="text-muted-foreground">Sesi Opname Stok ini tidak ada atau telah dihapus.</p>
                <Button variant="outline" onClick={() => router.back()}>Kembali</Button>
            </div>
        )
    }

    const itemsWithVariance = detail.stock_opname_items.filter(item => item.variance_qty !== 0)
    const totalItems = detail.stock_opname_items.length

    return (
        <div className="flex flex-col gap-6 max-w-5xl mx-auto">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.push('/stock-opname/history')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-foreground">Detail Stok Opname</h1>
                        <p className="text-muted-foreground">ID Referensi: {detail.id.split('-')[0]}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => alert("Fitur Export PDF akan segera hadir")}>
                        Export PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => alert("Fitur Export Excel akan segera hadir")}>
                        Export Excel
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-lg">Informasi Sesi</CardTitle>
                    </CardHeader>
                    <CardContent className="grid sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> Diselesaikan Pada</span>
                            <span className="font-medium text-sm">
                                {detail.completed_at ? new Date(detail.completed_at).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' }) : '-'}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground flex items-center gap-1"><User className="w-3 h-3" /> Dilakukan Oleh</span>
                            <span className="font-medium text-sm">{detail.profiles?.name || 'Sistem'}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground flex items-center gap-1"><Building2 className="w-3 h-3" /> Status</span>
                            <div>
                                <Badge variant={detail.status === 'completed' ? 'default' : 'secondary'}>
                                    {detail.status === 'completed' ? 'Selesai & Tersinkronisasi' : detail.status}
                                </Badge>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-muted/30">
                    <CardHeader>
                        <CardTitle className="text-lg">Ringkasan Temuan</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex justify-between items-center border-b pb-2">
                            <span className="text-sm text-muted-foreground">Total Item Diperiksa</span>
                            <span className="font-bold">{totalItems}</span>
                        </div>
                        <div className="flex justify-between items-center border-b pb-2">
                            <span className="text-sm text-muted-foreground">Item Sesuai Tepat</span>
                            <span className="font-bold text-emerald-600">{totalItems - itemsWithVariance.length}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Item Selisih (Meleset)</span>
                            <span className={`font-bold ${itemsWithVariance.length > 0 ? "text-amber-600" : ""}`}>{itemsWithVariance.length}</span>
                        </div>

                        {detail.notes && (
                            <div className="mt-4 p-3 bg-background rounded-md text-sm italic border">
                                <span className="block text-xs font-medium not-italic mb-1">Catatan Penanggung Jawab:</span>
                                "{detail.notes}"
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Daftar Selisih Stok (Variance Log)</CardTitle>
                    <CardDescription>
                        Hanya menampilkan item yang memiliki perbedaan antara catatan sistem dan perhitungan fisik.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {itemsWithVariance.length === 0 ? (
                        <div className="py-8 text-center border rounded-md bg-emerald-50/50 dark:bg-emerald-900/10">
                            <p className="font-medium text-emerald-700 dark:text-emerald-400">Pemeriksaan Sempurna</p>
                            <p className="text-sm text-emerald-600/80 dark:text-emerald-400/80">Semua fisik barang sesuai dengan catatan sistem.</p>
                        </div>
                    ) : (
                        <div className="border rounded-md">
                            <Table>
                                <TableHeader className="bg-muted/50">
                                    <TableRow>
                                        <TableHead>Produk</TableHead>
                                        <TableHead>Kategori</TableHead>
                                        <TableHead className="text-center">Stok Sistem</TableHead>
                                        <TableHead className="text-center bg-primary/5">Fisik (Aktual)</TableHead>
                                        <TableHead className="text-center">Selisih</TableHead>
                                        <TableHead>Keterangan Alasan</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {itemsWithVariance.map(item => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-medium">
                                                <div className="flex flex-col">
                                                    <span>{item.products?.name}</span>
                                                    <span className="text-xs text-muted-foreground font-mono">{item.products?.sku || "-"}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-xs text-muted-foreground">{item.products?.category || "-"}</TableCell>
                                            <TableCell className="text-center text-muted-foreground line-through decoration-muted-foreground/50">
                                                {item.system_qty} <span className="text-[10px]">{item.products?.unit}</span>
                                            </TableCell>
                                            <TableCell className="text-center font-bold bg-primary/5">
                                                {item.physical_qty} <span className="text-[10px] font-normal text-muted-foreground">{item.products?.unit}</span>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge variant={item.variance_qty > 0 ? "outline" : "destructive"}>
                                                    {item.variance_qty > 0 ? "+" : ""}{item.variance_qty}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <span className="text-sm uppercase flex items-center justify-center p-1 px-2 border rounded-full font-mono text-xs w-fit bg-muted max-w-full truncate" title={item.reason || "Tidak ada rincian"}>
                                                    {item.reason ? item.reason.replace('_', ' ') : 'Tanpa Keterangan'}
                                                </span>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

        </div>
    )
}
