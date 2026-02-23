"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getInventory, InventoryItem } from "../actions"
import { createStockOpnameSession, StockOpnameItemData } from "./actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Save, AlertTriangle, FileText, Loader2, Search } from "lucide-react"

export default function CreateStockOpnamePage() {
    const router = useRouter()
    const [inventory, setInventory] = useState<InventoryItem[]>([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [search, setSearch] = useState("")

    // Header data
    const [notes, setNotes] = useState("")

    // Tracking physical counts and reasons
    const [physicalCounts, setPhysicalCounts] = useState<Record<string, number>>({})
    const [reasons, setReasons] = useState<Record<string, string>>({})

    useEffect(() => {
        async function fetchInventory() {
            try {
                // For Stock Opname, we usually fetch all items or items by category. 
                // We'll fetch a large limit here for the form (realistically this should be paginated or categorized step-by-step)
                const { items } = await getInventory(undefined, 1, 500) // Getting up to 500 items for the form
                setInventory(items)

                // Initialize physical counts with system counts to make the form easier to fill out
                // The user only changes what is different
                const initialCounts: Record<string, number> = {}
                items.forEach(item => {
                    initialCounts[item.id] = item.qty
                })
                setPhysicalCounts(initialCounts)
            } catch (error) {
                console.error("Failed to fetch inventory:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchInventory()
    }, [])

    const filteredInventory = inventory.filter(item =>
        item.products?.name?.toLowerCase().includes(search.toLowerCase()) ||
        item.products?.category?.toLowerCase().includes(search.toLowerCase()) ||
        item.products?.sku?.toLowerCase().includes(search.toLowerCase())
    )

    const handlePhysicalCountChange = (itemId: string, value: string) => {
        const numValue = value === "" ? 0 : parseFloat(value)
        if (isNaN(numValue)) return

        setPhysicalCounts(prev => ({
            ...prev,
            [itemId]: numValue
        }))
    }

    const handleReasonChange = (itemId: string, value: string) => {
        setReasons(prev => ({
            ...prev,
            [itemId]: value
        }))
    }

    const handleSubmit = async () => {
        if (inventory.length === 0) return

        try {
            setSubmitting(true)

            // Assuming we are operating in the context of a specific branch. 
            // For MVP without context, we'll pick the first item's branch_id or a hardcoded one if empty.
            const branchId = inventory[0]?.branch_id

            if (!branchId) {
                alert("Branch ID not found.")
                setSubmitting(false)
                return
            }

            // Build the submission payload
            const itemsData: StockOpnameItemData[] = inventory.map(item => {
                const physicalQty = physicalCounts[item.id] !== undefined ? physicalCounts[item.id] : item.qty
                const varianceQty = physicalQty - item.qty

                return {
                    product_id: item.product_id,
                    system_qty: item.qty,
                    physical_qty: physicalQty,
                    variance_qty: varianceQty,
                    reason: varianceQty !== 0 ? reasons[item.id] : undefined
                }
            })

            const result = await createStockOpnameSession(branchId, notes, itemsData)

            if (result.success) {
                router.push('/stock-opname')
            } else {
                alert("Error: " + result.error)
            }

        } catch (error) {
            console.error("Submission failed", error)
            alert("Gagal menyimpan stok opname.")
        } finally {
            setSubmitting(false)
        }
    }

    const totalVariances = inventory.filter(item => {
        const pCount = physicalCounts[item.id]
        return pCount !== undefined && pCount !== item.qty
    }).length

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-6 max-w-6xl mx-auto">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Catat Stok Baru</h1>
                    <p className="text-muted-foreground">Pemeriksaan fisik stok di gudang dan rekonsiliasi dengan sistem.</p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-[1fr_300px]">
                <div className="flex flex-col gap-6">
                    <Card>
                        <CardHeader>
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <CardTitle>Formulir Input Stok</CardTitle>
                                    <CardDescription>Ubah "Fisik" jika terdapat perbedaan dengan "Sistem"</CardDescription>
                                </div>
                                <div className="relative w-full sm:w-[250px]">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Cari barang atau kategori..."
                                        className="pl-8"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="border rounded-md">
                                <Table>
                                    <TableHeader className="bg-muted">
                                        <TableRow>
                                            <TableHead className="w-[200px]">Produk</TableHead>
                                            <TableHead>Kategori</TableHead>
                                            <TableHead className="text-center">Sistem</TableHead>
                                            <TableHead className="w-[120px]">Fisik</TableHead>
                                            <TableHead className="text-center">Selisih</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredInventory.map(item => {
                                            const physicalQty = physicalCounts[item.id] !== undefined ? physicalCounts[item.id] : item.qty
                                            const variance = physicalQty - item.qty
                                            const hasVariance = variance !== 0

                                            return (
                                                <TableRow key={item.id} className={hasVariance ? "bg-amber-50/50 dark:bg-amber-900/10" : ""}>
                                                    <TableCell className="font-medium">
                                                        <div className="flex flex-col">
                                                            <span>{item.products?.name}</span>
                                                            <span className="text-xs text-muted-foreground font-mono">{item.products?.sku || "-"}</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-xs text-muted-foreground">{item.products?.category || "-"}</TableCell>
                                                    <TableCell className="text-center font-mono text-muted-foreground">
                                                        {item.qty} <span className="text-[10px]">{item.products?.unit}</span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            <Input
                                                                type="number"
                                                                min="0"
                                                                step="0.01"
                                                                className={`w-20 form-input ${hasVariance ? "border-amber-400 focus-visible:ring-amber-400" : ""}`}
                                                                value={physicalCounts[item.id] === undefined ? "" : physicalCounts[item.id]}
                                                                onChange={(e) => handlePhysicalCountChange(item.id, e.target.value)}
                                                            />
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        {hasVariance ? (
                                                            <div className="flex flex-col gap-2 items-center">
                                                                <span className={`font-bold drop-shadow-sm ${variance > 0 ? "text-emerald-600" : "text-destructive"}`}>
                                                                    {variance > 0 ? "+" : ""}{variance.toFixed(2)}
                                                                </span>
                                                                {/* Show Reason Dropdown only if there is a variance */}
                                                                <Select value={reasons[item.id] || "lainnya"} onValueChange={(val) => handleReasonChange(item.id, val)}>
                                                                    <SelectTrigger className="h-7 text-[10px] w-[110px]">
                                                                        <SelectValue placeholder="Alasan" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        <SelectItem value="busuk">Busuk/Rusak</SelectItem>
                                                                        <SelectItem value="tumpah">Tumpah</SelectItem>
                                                                        <SelectItem value="penyusutan">Penyusutan</SelectItem>
                                                                        <SelectItem value="salah_input">Salah Input</SelectItem>
                                                                        <SelectItem value="hilang">Hilang</SelectItem>
                                                                        <SelectItem value="lainnya">Lainnya</SelectItem>
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted-foreground">-</span>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="flex flex-col gap-6">
                    <Card className="sticky top-6">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <FileText className="h-5 w-5" />
                                Ringkasan Sesi
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2 border-b pb-4">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Total Item Diperiksa:</span>
                                    <span className="font-semibold">{inventory.length}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Item Ditemukan Selisih:</span>
                                    <span className={`font-bold ${totalVariances > 0 ? "text-amber-600" : ""}`}>{totalVariances}</span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">Catatan Sesi (Opsional)</label>
                                <Textarea
                                    placeholder="Tuliskan keterangan umum mengenai proses opname hari ini..."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    className="h-24"
                                />
                            </div>

                            {totalVariances > 0 && (
                                <div className="rounded-md bg-amber-50 p-3 sm:flex items-start gap-2 border border-amber-200">
                                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                                    <p className="text-xs text-amber-800">
                                        Ada selisih pada {totalVariances} item. Stok sistem akan diperbarui secara otomatis ketika sesi ini diselesaikan.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter>
                            <Button
                                className="w-full"
                                size="lg"
                                onClick={handleSubmit}
                                disabled={submitting || Object.keys(physicalCounts).length === 0}
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Menyimpan...
                                    </>
                                ) : (
                                    <>
                                        <Save className="mr-2 h-4 w-4" />
                                        Selesaikan Opname
                                    </>
                                )}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    )
}
