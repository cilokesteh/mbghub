"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, ChevronLeft, Trash2, Calculator } from "lucide-react"
import { deleteRecipe, getRecipe, calculateRecipeRequirements } from "./actions"
import { type RecipeWithItems } from "./../actions"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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

export default function RecipeDetailPage() {
    const params = useParams()
    const router = useRouter()
    const [recipe, setRecipe] = useState<RecipeWithItems | null>(null)
    const [loading, setLoading] = useState(true)
    const [pax, setPax] = useState<number>(1)
    const [scaledItems, setScaledItems] = useState<any[]>([])
    const [calculating, setCalculating] = useState(false)

    useEffect(() => {
        async function fetchRecipeData() {
            setLoading(true)
            try {
                const data = await getRecipe(params.id as string)
                if (data) {
                    setRecipe(data)
                    setScaledItems(data.items.map(i => ({
                        productId: i.product_id,
                        productName: i.product?.name || "Produk",
                        unit: i.product?.unit || "",
                        grossQty: i.gross_qty,
                        netQty: i.net_qty
                    })))
                } else {
                    toast.error("Resep tidak ditemukan")
                    router.push("/recipes")
                }
            } catch (error) {
                toast.error("Gagal memuat resep")
            } finally {
                setLoading(false)
            }
        }
        fetchRecipeData()
    }, [params.id, router])

    const handleDelete = async () => {
        try {
            await deleteRecipe(params.id as string)
            toast.success("Resep berhasil dihapus")
            router.push("/recipes")
        } catch (error) {
            toast.error("Gagal menghapus resep")
        }
    }

    const handleCalculate = async () => {
        if (pax < 1) {
            toast.error("Jumlah PAX minimal 1")
            return
        }
        setCalculating(true)
        try {
            const result = await calculateRecipeRequirements(params.id as string, pax)
            setScaledItems(result.ingredients)
        } catch (error) {
            toast.error("Gagal menjumlahkan kebutuhan resep")
        } finally {
            setCalculating(false)
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (!recipe) return null

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={() => router.back()}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">{recipe.name}</h1>
                        <p className="text-sm text-muted-foreground">Detail Resep dan Komposisi Bahan Baku</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {/* Placeholder for future edit functionality */}
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive">
                                <Trash2 className="mr-2 h-4 w-4" /> Hapus
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-background">
                            <AlertDialogHeader>
                                <AlertDialogTitle>Hapus Resep?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Apakah Anda yakin ingin menghapus resep ini? Tindakan ini tidak dapat dibatalkan. Resep yang sudah digunakan di dalam Menu tidak akan menghapus data menu tersebut, namun datanya menjadi yatim piatu.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Batal</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Hapus</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
                <Card className="md:col-span-1 border-primary/20">
                    <CardHeader className="bg-muted/30 pb-4 border-b">
                        <CardTitle className="text-lg">Kalkulator Porsi (PAX)</CardTitle>
                        <CardDescription>Hitung proyeksi kebutuhan baku total.</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label>Jumlah Porsi (PAX)</Label>
                            <div className="flex gap-2">
                                <Input
                                    type="number"
                                    min="1"
                                    value={pax}
                                    onChange={(e) => setPax(parseInt(e.target.value) || 1)}
                                />
                                <Button onClick={handleCalculate} disabled={calculating}>
                                    {calculating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle>BOM: Bill of Materials</CardTitle>
                        <CardDescription>Daftar bahan baku yang dibutuhkan untuk <span className="font-bold text-primary">{pax} Porsi (PAX)</span> total resep ini.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="border rounded-lg overflow-hidden">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-muted text-muted-foreground border-b">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">Nama Produk</th>
                                        <th className="px-4 py-3 font-medium text-right">Berat Kotor</th>
                                        <th className="px-4 py-3 font-medium text-right">Berat Bersih</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {scaledItems.map((item, idx) => (
                                        <tr key={idx} className="hover:bg-muted/50 transition-colors">
                                            <td className="px-4 py-3 font-medium">{item.productName}</td>
                                            <td className="px-4 py-3 text-right">{Number(item.grossQty).toFixed(2)} {item.unit}</td>
                                            <td className="px-4 py-3 text-right">{Number(item.netQty).toFixed(2)} {item.unit}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {scaledItems.length === 0 && (
                                <div className="p-8 text-center text-muted-foreground">
                                    Tidak ada data bahan baku.
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Cara Memasak / Catatan</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="whitespace-pre-wrap text-muted-foreground border p-4 rounded-md min-h-[100px] bg-muted/10">
                        {recipe.description || "Tidak ada deskripsi atau cara memasak."}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
