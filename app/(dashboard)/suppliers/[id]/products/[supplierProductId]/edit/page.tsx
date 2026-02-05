"use client"

import { useState, useEffect, useActionState, use } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import { getSupplierProduct, updateSupplierProduct } from "./actions"
import { useFormStatus } from "react-dom"

export default function EditSupplierProductPage({
    params,
}: {
    params: Promise<{ id: string; supplierProductId: string }>
}) {
    const { id, supplierProductId } = use(params)
    const [isLoading, setIsLoading] = useState(true)
    const [productName, setProductName] = useState("")
    const [productUnit, setProductUnit] = useState("")
    const [initialData, setInitialData] = useState<{
        price: string;
        minOrderQty: string;
        maxDailyCapacity: string;
        leadTime: string;
        isAvailable: boolean;
        notes: string;
    } | null>(null)


    const updateSupplierProductWithId = updateSupplierProduct.bind(null, supplierProductId, id)
    const [state, formAction] = useActionState(updateSupplierProductWithId, null)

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
            try {
                const { data, error } = await getSupplierProduct(supplierProductId, id)

                if (data) {
                    setProductName(data.product?.name || "Unknown Product")
                    setProductUnit(data.product?.unit || "")
                    const newFormData = {
                        price: data.price.toString(),
                        minOrderQty: data.min_order_qty?.toString() || "0",
                        maxDailyCapacity: data.max_daily_capacity?.toString() || "",
                        leadTime: data.lead_time_hours?.toString() || "24",
                        isAvailable: data.available ?? true,
                        notes: data.notes || "",
                    }
                    setFormData(newFormData)
                    setInitialData(newFormData)
                }
            } catch (err) {
                console.error("Failed to fetch product", err)
            } finally {
                setIsLoading(false)
            }
        }

        fetchSupplierProduct()
    }, [id, supplierProductId])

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

            <form action={formAction}>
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
                                name="price"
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
                                    name="minOrderQty"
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
                                    name="maxDailyCapacity"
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
                                name="leadTime"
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
                                name="notes"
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
                            <input type="hidden" name="isAvailable" value={String(formData.isAvailable)} />
                        </div>
                    </CardContent>
                </Card>

                {state?.error && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</div>}

                <div className="mt-6 flex items-center gap-4">
                    <SubmitButton />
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

function SubmitButton() {
    const { pending } = useFormStatus()
    return (
        <Button type="submit" disabled={pending}>
            {pending ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Menyimpan...
                </>
            ) : (
                "Simpan Perubahan"
            )}
        </Button>
    )
}
