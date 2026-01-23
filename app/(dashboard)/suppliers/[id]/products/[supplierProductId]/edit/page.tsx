"use client"

import type React from "react"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"

export default function EditSupplierProductPage({
    params,
}: {
    params: Promise<{ id: string; supplierProductId: string }>
}) {
    const { id, supplierProductId } = use(params)
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [productName, setProductName] = useState("")
    const [productUnit, setProductUnit] = useState("")

    const [formData, setFormData] = useState({
        price: "",
        minOrderQty: "0",
        maxDailyCapacity: "",
        leadTime: "24",
        isAvailable: true,
        notes: "",
    })

    useEffect(() => {
        async function fetchSupplierProduct() {
            const supabase = createClient()
            const { data, error } = await supabase
                .from("supplier_products")
                .select(`
          *,
          product:products(name, unit)
        `)
                .eq("id", supplierProductId)
                .eq("supplier_id", id) // Ensure it belongs to this supplier
                .single()

            if (error) {
                setError("Gagal memuat data produk supplier")
                setIsLoading(false)
                return
            }

            if (data) {
                setProductName(data.product?.name || "Unknown Product")
                setProductUnit(data.product?.unit || "")
                setFormData({
                    price: data.price.toString(),
                    minOrderQty: data.min_order_qty?.toString() || "0",
                    maxDailyCapacity: data.max_daily_capacity?.toString() || "",
                    leadTime: data.lead_time_hours?.toString() || "24",
                    isAvailable: data.available ?? true,
                    notes: data.notes || "",
                })
            }
            setIsLoading(false)
        }

        fetchSupplierProduct()
    }, [id, supplierProductId])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSaving(true)
        setError(null)

        const supabase = createClient()

        try {
            const { error: updateError } = await supabase
                .from("supplier_products")
                .update({
                    price: Number.parseFloat(formData.price),
                    min_order_qty: Number.parseFloat(formData.minOrderQty) || 0,
                    max_daily_capacity: formData.maxDailyCapacity ? Number.parseFloat(formData.maxDailyCapacity) : null,
                    lead_time_hours: Number.parseInt(formData.leadTime),
                    available: formData.isAvailable,
                    notes: formData.notes,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", supplierProductId)

            if (updateError) throw updateError

            router.push(`/suppliers/${id}/products`)
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal memperbarui produk supplier")
            setIsSaving(false)
        }
    }

    if (isLoading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href={`/suppliers/${id}/products`}>
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Ubah Detail Produk</h1>
                    <p className="text-muted-foreground">Perbarui informasi penawaran produk untuk pemasok ini</p>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardHeader>
                        <CardTitle>{productName}</CardTitle>
                        <CardDescription>Sesuaikan harga dan ketersediaan untuk produk ini</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="price">Harga Satuan (IDR) /{productUnit}</Label>
                            <Input
                                id="price"
                                type="number"
                                required
                                value={formData.price}
                                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                placeholder="0"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="minOrderQty">Min. Order ({productUnit})</Label>
                                <Input
                                    id="minOrderQty"
                                    type="number"
                                    value={formData.minOrderQty}
                                    onChange={(e) => setFormData({ ...formData, minOrderQty: e.target.value })}
                                    placeholder="0"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="maxDailyCapacity">Kapasitas Harian ({productUnit})</Label>
                                <Input
                                    id="maxDailyCapacity"
                                    type="number"
                                    value={formData.maxDailyCapacity}
                                    onChange={(e) => setFormData({ ...formData, maxDailyCapacity: e.target.value })}
                                    placeholder="Tak terbatas"
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="leadTime">Waktu Tunggu (Jam)</Label>
                            <Input
                                id="leadTime"
                                type="number"
                                required
                                value={formData.leadTime}
                                onChange={(e) => setFormData({ ...formData, leadTime: e.target.value })}
                                placeholder="24"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="notes">Catatan</Label>
                            <Textarea
                                id="notes"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                placeholder="Catatan tambahan tentang produk ini..."
                                rows={3}
                            />
                        </div>

                        <div className="flex items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                                <Label htmlFor="available">Status Ketersediaan</Label>
                                <p className="text-sm text-muted-foreground">Aktifkan jika produk ini tersedia untuk dipesan</p>
                            </div>
                            <Switch
                                id="available"
                                checked={formData.isAvailable}
                                onCheckedChange={(checked) => setFormData({ ...formData, isAvailable: checked })}
                            />
                        </div>
                    </CardContent>
                </Card>

                {error && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

                <div className="mt-6 flex items-center gap-4">
                    <Button type="submit" disabled={isSaving}>
                        {isSaving ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Menyimpan...
                            </>
                        ) : (
                            "Simpan Perubahan"
                        )}
                    </Button>
                    <Link href={`/suppliers/${id}/products`}>
                        <Button type="button" variant="outline">
                            Batal
                        </Button>
                    </Link>
                </div>
            </form>
        </div>
    )
}
