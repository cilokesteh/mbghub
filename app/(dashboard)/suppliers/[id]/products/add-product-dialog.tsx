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
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Plus, Check, ChevronsUpDown } from "lucide-react"
import { useRouter } from "next/navigation"
// Command imports removed
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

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
    const [openCombobox, setOpenCombobox] = useState(false)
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

    const [searchQuery, setSearchQuery] = useState("")

    // Filter out empty options or handle search in future
    const products = availableProducts

    const filteredProducts = products
        .filter((product) =>
            product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (product.sku && product.sku.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        .slice(0, 10)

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
            setSearchQuery("")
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
                        <Popover open={openCombobox} onOpenChange={setOpenCombobox} modal={true}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={openCombobox}
                                    className="w-full justify-between"
                                >
                                    {formData.productId
                                        ? products.find((product) => product.id === formData.productId)?.name
                                        : "Pilih produk..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0" align="start" disablePortal={true}>
                                <div className="flex flex-col">
                                    <div className="flex items-center border-b px-3">
                                        <div className="mr-2 h-4 w-4 shrink-0 opacity-50">
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                width="24"
                                                height="24"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="h-4 w-4"
                                            >
                                                <circle cx="11" cy="11" r="8" />
                                                <path d="m21 21-4.3-4.3" />
                                            </svg>
                                        </div>
                                        <input
                                            className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                            placeholder="Cari produk..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                    <div className="max-h-[300px] overflow-y-auto p-1">
                                        {filteredProducts.length === 0 && (
                                            <div className="py-6 text-center text-sm text-muted-foreground">
                                                Produk tidak ditemukan.
                                            </div>
                                        )}
                                        {filteredProducts.map((product) => (
                                            <div
                                                key={product.id}
                                                className={cn(
                                                    "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
                                                    formData.productId === product.id ? "bg-accent text-accent-foreground" : ""
                                                )}
                                                onClick={() => {
                                                    setFormData({ ...formData, productId: product.id === formData.productId ? "" : product.id })
                                                    setOpenCombobox(false)
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        formData.productId === product.id ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                {product.name} ({product.unit})
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover>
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
