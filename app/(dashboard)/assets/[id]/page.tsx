"use client"

import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Barcode from "react-barcode"
import { updateAssetDetail, updateAssetQuantity } from "./actions"
import { getAssetById } from "../actions"
import { Asset, AssetTransactionType } from "@/lib/types/database"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ArrowLeft, Edit, Printer, Loader2, AlertCircle, Wrench, Trash2, Recycle, ArrowUpLeft } from "lucide-react"

export default function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params)
    const router = useRouter()

    const [asset, setAsset] = useState<Asset | null>(null)
    const [loading, setLoading] = useState(true)

    // Edit location state
    const [isEditingLocation, setIsEditingLocation] = useState(false)
    const [newLocation, setNewLocation] = useState("")

    // Status change modal state
    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false)
    const [transactionType, setTransactionType] = useState<AssetTransactionType | "">("")
    const [transactionQty, setTransactionQty] = useState(1)
    const [transactionNotes, setTransactionNotes] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)

    const fetchAsset = async () => {
        setLoading(true)
        const data = await getAssetById(id)
        if (data) {
            setAsset(data as any)
            setNewLocation(data.location || "")
        }
        setLoading(false)
    }

    useEffect(() => {
        fetchAsset()
    }, [id])

    const handleUpdateLocation = async () => {
        setIsSubmitting(true)
        try {
            const res = await updateAssetDetail(id, { location: newLocation })
            if (res.error) throw new Error(res.error)
            toast.success("Lokasi berhasil diperbarui")
            setIsEditingLocation(false)
            fetchAsset()
        } catch (error: any) {
            toast.error(error.message)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleTransactionSubmit = async () => {
        if (!transactionType) return toast.error("Pilih jenis pembaruan status")
        if (transactionQty <= 0) return toast.error("Kuantitas tidak valid")

        // Validation based on active quantities
        const activeQty = asset ? asset.quantity - asset.quantity_lost - asset.quantity_disposed - asset.quantity_retired - asset.quantity_maintenance : 0

        if (transactionType !== 'returned_to_active' && transactionQty > activeQty) {
            return toast.error("Kuantitas melebihi stok aktif")
        }
        if (transactionType === 'returned_to_active' && asset && transactionQty > asset.quantity_maintenance) {
            return toast.error("Kuantitas melebihi jumlah dalam perbaikan")
        }

        setIsSubmitting(true)
        try {
            const res = await updateAssetQuantity(id, transactionType, transactionQty, transactionNotes)
            if (res.error) throw new Error(res.error)
            toast.success("Status kuantitas berhasil diperbarui")
            setIsStatusModalOpen(false)
            setTransactionType("")
            setTransactionQty(1)
            setTransactionNotes("")
            fetchAsset()
        } catch (error: any) {
            toast.error(error.message)
        } finally {
            setIsSubmitting(false)
        }
    }

    const printTag = () => {
        window.print()
    }

    if (loading) {
        return <div className="flex justify-center items-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
    }

    if (!asset) {
        return <div className="text-center py-20">Aset tidak ditemukan.</div>
    }

    const activeQty = asset.quantity - asset.quantity_lost - asset.quantity_disposed - asset.quantity_retired - asset.quantity_maintenance

    // Quick straight line depreciation calculation
    const yearsSincePurchase = Math.max(0, (new Date().getTime() - new Date(asset.purchase_date).getTime()) / (1000 * 3600 * 24 * 365.25))
    const depreciationRate = (asset.purchase_price - asset.salvage_value) / asset.useful_life_years
    const currentUnitValue = Math.max(asset.salvage_value, asset.purchase_price - (depreciationRate * yearsSincePurchase))
    const totalActiveValue = currentUnitValue * activeQty

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)
    }

    return (
        <div className="flex flex-col gap-6 max-w-6xl mx-auto printable-area">
            <style jsx global>{`
                @media print {
                    body * { visibility: hidden; }
                    .print-only-container, .print-only-container * { visibility: visible; }
                    .print-only-container {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                    }
                    .hide-on-print { display: none !important; }
                }
            `}</style>

            <div className="flex items-center gap-4 hide-on-print">
                <Button variant="outline" size="icon" asChild>
                    <Link href="/assets">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Detail Aset</h1>
                    <p className="text-muted-foreground">{asset.asset_number}</p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3 hide-on-print">
                {/* Status Column */}
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>{asset.name}</CardTitle>
                                <CardDescription>{asset.description || "Tidak ada deksripsi tambahan"}</CardDescription>
                            </div>
                            <Button variant="outline" size="sm" onClick={() => setIsStatusModalOpen(true)}>
                                Perbarui Kuantitas
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                                <div className="space-y-1">
                                    <span className="text-sm text-muted-foreground">Qty Awal</span>
                                    <div className="font-medium text-lg">{asset.quantity}</div>
                                </div>
                                <div className="space-y-1 border-l pl-4">
                                    <span className="text-sm text-muted-foreground flex items-center gap-1">Aktif <span className="w-2 h-2 rounded-full bg-green-500"></span></span>
                                    <div className="font-bold text-lg text-green-600 dark:text-green-400">{activeQty}</div>
                                </div>
                                <div className="space-y-1 border-l pl-4">
                                    <span className="text-sm text-muted-foreground flex items-center gap-1">Perbaikan <Wrench className="w-3 h-3" /></span>
                                    <div className="font-medium text-lg text-amber-600 dark:text-amber-400">{asset.quantity_maintenance}</div>
                                </div>
                                <div className="space-y-1 border-l pl-4">
                                    <span className="text-sm text-muted-foreground">Lainnya</span>
                                    <div className="font-medium text-lg text-red-600 dark:text-red-400 text-sm">
                                        Hilang: {asset.quantity_lost} <br />
                                        Afkir: {asset.quantity_disposed} <br />
                                        Pensiun: {asset.quantity_retired}
                                    </div>
                                </div>
                            </div>

                            <Separator className="my-4" />

                            <h3 className="font-medium mb-3">Nilai Depresiasi (Perkiraan)</h3>
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-sm bg-muted/30 p-4 rounded-lg">
                                <div>
                                    <p className="text-muted-foreground">Harga Beli Satuan</p>
                                    <p className="font-medium">{formatCurrency(asset.purchase_price)}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Nilai Sisa</p>
                                    <p className="font-medium">{formatCurrency(asset.salvage_value)}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Umur / Pemakaian</p>
                                    <p className="font-medium">{asset.useful_life_years} thn / {yearsSincePurchase.toFixed(1)} thn</p>
                                </div>
                                <div className="bg-primary/10 p-2 rounded -mt-2 -mb-2 flex items-center flex-col justify-center border border-primary/20">
                                    <p className="text-xs text-primary font-medium">Nilai Buku / Unit Saat Ini</p>
                                    <p className="font-bold text-primary">{formatCurrency(currentUnitValue)}</p>
                                </div>
                            </div>

                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Riwayat Transaksi Aset</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {asset.transactions && asset.transactions.length > 0 ? (
                                <div className="space-y-4">
                                    {asset.transactions.map((tx) => (
                                        <div key={tx.id} className="flex justify-between items-start border-b pb-4 last:border-0 last:pb-0">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline">{tx.transaction_type}</Badge>
                                                    <span className="font-medium">Qty: {tx.quantity}</span>
                                                </div>
                                                <p className="text-sm text-muted-foreground mt-1">Oleh {(tx.reporter as any)?.full_name || "Sistem"} pada {new Date(tx.created_at).toLocaleDateString('id-ID')}</p>
                                                {tx.notes && <p className="text-sm mt-2 italic">"{tx.notes}"</p>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-center text-muted-foreground py-4">Belum ada riwayat transaksi</p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Info Column */}
                <div className="md:col-span-1 space-y-6">
                    {/* The Printable Tag Card */}
                    <Card className="print-only-container">
                        <CardHeader className="hide-on-print flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Tag Aset (Barcode)</CardTitle>
                            <Button variant="ghost" size="icon" onClick={printTag}>
                                <Printer className="h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="flex flex-col items-center justify-center pt-6 pb-6">
                            <div className="border-2 border-dashed border-gray-300 p-4 rounded-xl flex flex-col items-center justify-center bg-white text-black w-64">
                                <span className="font-bold text-lg mb-1">{asset.name}</span>
                                <span className="text-xs text-gray-500 mb-2">{asset.location || "Lokasi Belum Ditentukan"}</span>
                                <Barcode value={asset.asset_number} width={1.5} height={50} displayValue={true} fontSize={14} margin={0} background="transparent" />
                                <span className="text-[10px] text-gray-400 mt-3 pt-2 border-t w-full text-center">Properti Dapur Nusantara</span>
                            </div>
                            <p className="text-xs text-muted-foreground text-center mt-4 hide-on-print">Gunakan tombol print untuk mencetak stiker barcode.</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium">Informasi Lokasi & Pencatat</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <Label className="text-xs text-muted-foreground">Lokasi Saat Ini</Label>
                                {isEditingLocation ? (
                                    <div className="flex items-center gap-2 mt-1">
                                        <Input value={newLocation} onChange={(e) => setNewLocation(e.target.value)} className="h-8" />
                                        <Button size="sm" onClick={handleUpdateLocation} disabled={isSubmitting}>Simpan</Button>
                                        <Button size="sm" variant="ghost" onClick={() => { setIsEditingLocation(false); setNewLocation(asset.location || "") }}>Batal</Button>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between mt-1">
                                        <span className="font-medium">{asset.location || "-"}</span>
                                        <Button variant="ghost" size="sm" onClick={() => setIsEditingLocation(true)}><Edit className="h-3 w-3" /></Button>
                                    </div>
                                )}
                            </div>
                            <Separator />
                            <div>
                                <Label className="text-xs text-muted-foreground">Diregistrasi Oleh</Label>
                                <p className="font-medium mt-1">{(asset.creator as any)?.full_name || "Sistem"}</p>
                            </div>
                            <div>
                                <Label className="text-xs text-muted-foreground">Tgl Beroperasi / Pembelian</Label>
                                <p className="font-medium mt-1">{new Date(asset.purchase_date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                            </div>
                            {asset.order_item_id && (
                                <div>
                                    <Label className="text-xs text-muted-foreground">Ref. Pesanan Pembelian</Label>
                                    <p className="font-medium mt-1 text-primary cursor-pointer hover:underline">Lihat Pesanan</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Status Change Modal */}
            <Dialog open={isStatusModalOpen} onOpenChange={setIsStatusModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Perbarui Kuantitas & Status</DialogTitle>
                        <DialogDescription>
                            Pindahkan sebagian atau seluruh kuantitas aset ke status perbaikan, hilang, atau afkir.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Tindakan</Label>
                            <Select value={transactionType} onValueChange={(val: any) => setTransactionType(val)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih pembaruan status..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="maintenance"><span className="flex items-center gap-2"><Wrench className="w-4 h-4 text-amber-500" /> Kirim ke Perbaikan</span></SelectItem>
                                    {asset.quantity_maintenance > 0 && <SelectItem value="returned_to_active"><span className="flex items-center gap-2"><ArrowUpLeft className="w-4 h-4 text-green-500" /> Selesai Perbaikan (Kembali Aktif)</span></SelectItem>}
                                    <SelectItem value="lost"><span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 text-red-500" /> Laporkan Hilang</span></SelectItem>
                                    <SelectItem value="disposed"><span className="flex items-center gap-2"><Trash2 className="w-4 h-4 text-red-700" /> Laporkan Rusak/Afkir</span></SelectItem>
                                    <SelectItem value="retired"><span className="flex items-center gap-2"><Recycle className="w-4 h-4 text-gray-500" /> Pensiunkan Aset</span></SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Kuantitas yang Diproses</Label>
                            <Input type="number" min="1" max={transactionType === 'returned_to_active' ? asset.quantity_maintenance : activeQty} value={transactionQty} onChange={(e) => setTransactionQty(parseInt(e.target.value) || 0)} />
                            <p className="text-xs text-muted-foreground">
                                Maksimal: {transactionType === 'returned_to_active' ? asset.quantity_maintenance : activeQty} unit
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label>Keterangan / Catatan</Label>
                            <Input placeholder="Alasan perbaikan, no tiket perbaikan, penyebab hilang, dll" value={transactionNotes} onChange={(e) => setTransactionNotes(e.target.value)} />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsStatusModalOpen(false)}>Batal</Button>
                        <Button onClick={handleTransactionSubmit} disabled={isSubmitting || !transactionType || transactionQty <= 0}>
                            {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Simpan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
