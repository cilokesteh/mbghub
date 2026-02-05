"use client"

import { useState, useEffect, use, useActionState } from "react"
import { useFormStatus } from "react-dom"
import { useRouter } from "next/navigation" // Still needed for client-side routing like Cancel
// import { createClient } from "@/lib/supabase/client" // REMOVE
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, Thermometer, Trash2 } from "lucide-react"
import Link from "next/link"
import { getProduct, updateProduct, deleteProduct } from "./actions"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

const categories = ["Protein", "Seafood", "Sayuran", "Bumbu", "Staples", "Dairy", "Fruits", "Beverages", "Other"]

const units = ["kg", "gram", "piece", "ikat", "butir", "liter", "ml", "pack", "box"]

export default function EditProductPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    // const router = useRouter() // Use router for refreshing after delete? Or let server action handle it.
    // Server action handles redirect after delete.

    // const [isLoading, setIsLoading] = useState(false) // Handled by useFormStatus
    const [isDeleting, setIsDeleting] = useState(false)
    const [fetchError, setFetchError] = useState<string | null>(null)
    const [formData, setFormData] = useState({
        name: "",
        sku: "",
        description: "",
        category: "",
        unit: "kg",
        perishability_score: 5,
        is_active: true,
    })

    const updateProductWithId = updateProduct.bind(null, id)
    const [state, formAction] = useActionState(updateProductWithId, null)

    useEffect(() => {
        async function fetchProduct() {
            try {
                const { product, error } = await getProduct(id)
                if (error || !product) {
                    setFetchError(error || "Product not found")
                    return
                }

                setFormData({
                    name: product.name || "",
                    sku: product.sku || "",
                    description: product.description || "",
                    category: product.category || "",
                    unit: product.unit || "kg",
                    perishability_score: product.perishability_score || 5,
                    is_active: product.is_active ?? true,
                })
            } catch (err) {
                setFetchError("Gagal memuat produk")
            }
        }

        fetchProduct()
    }, [id])


    const handleDelete = async () => {
        setIsDeleting(true)
        try {
            const result = await deleteProduct(id)
            if (result?.error) {
                alert(result.error)
                setIsDeleting(false)
            }
            // If success, redirect happens in server action
        } catch (err) {
            alert("Gagal menghapus produk")
            setIsDeleting(false)
        }
    }

    const getPerishabilityLabel = (score: number) => {
        if (score >= 8) return "Tinggi - Sangat mudah rusak, butuh pengiriman cepat"
        if (score >= 5) return "Sedang - Daya tahan sedang"
        return "Rendah - Daya tahan lama"
    }

    if (fetchError) {
        return (
            <div className="p-8 text-center text-destructive">
                <h2 className="text-lg font-bold">Error</h2>
                <p>{fetchError}</p>
                <Link href="/products">
                    <Button variant="outline" className="mt-4">Back to Products</Button>
                </Link>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href={`/products/${id}`}>
                        <Button variant="ghost" size="icon">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Ubah Produk</h1>
                        <p className="text-muted-foreground">Perbarui informasi produk</p>
                    </div>
                </div>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Hapus
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Hapus Produk</AlertDialogTitle>
                            <AlertDialogDescription>
                                Apakah Anda yakin ingin menghapus produk ini? Tindakan ini tidak dapat dibatalkan dan akan menghapus semua
                                data terkait, termasuk riwayat pemasok.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Batal</AlertDialogCancel>
                            <AlertDialogAction
                                onClick={handleDelete}
                                className="bg-destructive hover:bg-destructive/90"
                            >
                                {isDeleting ? "Menghapus..." : "Hapus"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>

            <form action={formAction}>
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Basic Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Informasi Produk</CardTitle>
                            <CardDescription>Detail dasar produk</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nama Produk *</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="sku">SKU</Label>
                                <Input
                                    id="sku"
                                    name="sku"
                                    value={formData.sku}
                                    onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="description">Deskripsi</Label>
                                <Textarea
                                    id="description"
                                    name="description"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    rows={3}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="category">Kategori</Label>
                                    <Select
                                        value={formData.category} // UI control only
                                        onValueChange={(value) => setFormData({ ...formData, category: value })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih kategori" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((cat) => (
                                                <SelectItem key={cat} value={cat}>
                                                    {cat}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <input type="hidden" name="category" value={formData.category} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="unit">Satuan *</Label>
                                    <Select
                                        value={formData.unit}
                                        onValueChange={(value) => setFormData({ ...formData, unit: value })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih satuan" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {units.map((unit) => (
                                                <SelectItem key={unit} value={unit}>
                                                    {unit}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <input type="hidden" name="unit" value={formData.unit} />
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-4">
                                <div className="space-y-0.5">
                                    <Label htmlFor="active">Status Aktif</Label>
                                    <p className="text-sm text-muted-foreground">Aktifkan produk ini di katalog</p>
                                </div>
                                <Switch
                                    id="active"
                                    checked={formData.is_active}
                                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                                />
                                <input type="hidden" name="is_active" value={String(formData.is_active)} />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Perishability */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Pengaturan Ketahanan</CardTitle>
                            <CardDescription>Seberapa cepat produk ini rusak</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
                                <Thermometer className="h-8 w-8 text-warning" />
                                <div>
                                    <p className="font-medium">Skor Ketahanan: {formData.perishability_score}/10</p>
                                    <p className="text-sm text-muted-foreground">{getPerishabilityLabel(formData.perishability_score)}</p>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <Label>Sesuaikan Skor</Label>
                                <Slider
                                    value={[formData.perishability_score]}
                                    onValueChange={(value) => setFormData({ ...formData, perishability_score: value[0] })}
                                    min={1}
                                    max={10}
                                    step={1}
                                    className="w-full"
                                />
                                <input type="hidden" name="perishability_score" value={formData.perishability_score} />
                                <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>1 - Tahan lama</span>
                                    <span>10 - Sangat mudah rusak</span>
                                </div>
                            </div>
                            <div className="rounded-lg border border-border p-3 bg-muted/50">
                                <p className="text-sm text-muted-foreground">
                                    <strong>Tips:</strong> Skor ketahanan yang lebih tinggi akan memprioritaskan pemasok terdekat dan waktu pengiriman yang lebih cepat dalam rekomendasi.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {state?.error && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</div>}

                <div className="mt-6 flex items-center gap-4">
                    <SubmitButton />
                    <Link href={`/products/${id}`}>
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
