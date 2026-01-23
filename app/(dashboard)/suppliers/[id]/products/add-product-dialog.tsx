"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Plus } from "lucide-react"
import { useRouter } from "next/navigation"

interface Product {
    id: string
    name: string
    sku: string | null
    unit: string
}

export function AddProductDialog({
    supplierId,
    availableProducts,
}: {
    supplierId: string
    availableProducts: Product[]
}) {
    const [open, setOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    const [formData, setFormData] = useState({
        productId: "",
        price: "",
        minOrderQty: "0",
        maxDailyCapacity: "",
        leadTime: "24",
        isAvailable: true,
        notes: "",
    })

    // Filter out empty options or handle search in future
    const products = availableProducts

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)

        if (!formData.productId) {
            setError("Silakan pilih produk")
            setIsLoading(false)
            return
        }

        const supabase = createClient()

        try {
            const { error: insertError } = await supabase.from("supplier_products").insert({
                supplier_id: supplierId,
                product_id: formData.productId,
                price: Number.parseFloat(formData.price),
                min_order_qty: Number.parseFloat(formData.minOrderQty) || 0,
                max_daily_capacity: formData.maxDailyCapacity ? Number.parseFloat(formData.maxDailyCapacity) : null,
                lead_time_hours: Number.parseInt(formData.leadTime),
                available: formData.isAvailable,
                notes: formData.notes,
            })

            if (insertError) throw insertError

            setOpen(false)
            setFormData({
                productId: "",
                price: "",
                minOrderQty: "0",
                maxDailyCapacity: "",
                leadTime: "24",
                isAvailable: true,
                notes: "",
            })
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal menambahkan produk")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Tambah Produk
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] overflow-y-auto max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Tambah Produk ke Pemasok</DialogTitle>
                    <DialogDescription>
                        Pilih produk dari katalog master untuk ditambahkan ke pemasok ini.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="product">Produk</Label>
                        <Select
                            value={formData.productId}
                            onValueChange={(value) => setFormData({ ...formData, productId: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih produk..." />
                            </SelectTrigger>
                            <SelectContent>
                                {products.length > 0 ? (
                                    products.map((product) => (
                                        <SelectItem key={product.id} value={product.id}>
                                            {product.name} ({product.unit})
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="p-2 text-sm text-muted-foreground text-center">
                                        Semua produk sudah ditambahkan
                                    </div>
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="price">Harga Satuan (IDR)</Label>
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
                            <Label htmlFor="minOrderQty">Min. Order</Label>
                            <Input
                                id="minOrderQty"
                                type="number"
                                value={formData.minOrderQty}
                                onChange={(e) => setFormData({ ...formData, minOrderQty: e.target.value })}
                                placeholder="0"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="maxDailyCapacity">Kapasitas Harian</Label>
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
                            placeholder="Catatan tambahan..."
                            rows={3}
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <Label htmlFor="available">Status Ketersediaan</Label>
                        <Switch
                            id="available"
                            checked={formData.isAvailable}
                            onCheckedChange={(checked) => setFormData({ ...formData, isAvailable: checked })}
                        />
                    </div>
                    {error && <div className="text-sm text-destructive">{error}</div>}
                    <DialogFooter>
                        <Button type="submit" disabled={isLoading || products.length === 0}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Simpan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
