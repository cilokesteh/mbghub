"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { useForm, useFieldArray } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, ChevronLeft, Trash2, Plus, Calendar } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { updateMenu } from "./actions"
import { getMenu } from "./../../actions"

const menuItemSchema = z.object({
    id: z.string().optional(),
    type: z.enum(["recipe", "product"]),
    referenceId: z.string().min(1, { message: "Harap pilih item" }),
    plannedQuantity: z.coerce.number().min(0.01, { message: "Porsi/kuantitas harus lebih dari 0" }),
})

const menuFormSchema = z.object({
    menuDate: z.string().min(1, { message: "Tanggal menu harus diisi" }),
    items: z.array(menuItemSchema).min(1, { message: "Minimal harus ada 1 item menu (resep/produk)" }),
})

type MenuFormValues = z.infer<typeof menuFormSchema>

export default function EditMenuPage() {
    const router = useRouter()
    const params = useParams()
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    const [recipes, setRecipes] = useState<any[]>([])
    const [products, setProducts] = useState<any[]>([])

    const form = useForm<MenuFormValues>({
        resolver: zodResolver(menuFormSchema),
        defaultValues: {
            menuDate: "",
            items: [],
        },
    })

    const { fields, append, remove } = useFieldArray({
        name: "items",
        control: form.control,
    })

    // Set min date to 14 days from now as per requirement
    const minDate = new Date()
    minDate.setDate(minDate.getDate() + 14)
    const minDateStr = minDate.toISOString().split('T')[0]

    useEffect(() => {
        async function fetchInitialData() {
            setLoading(true)
            try {
                const supabase = createClient()
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) return

                const menuData = await getMenu(params.id as string)
                if (!menuData) {
                    toast.error("Data jadwal menu tidak ditemukan")
                    router.push("/menus")
                    return
                }

                if (menuData.status !== "draft" && menuData.status !== "open") {
                    toast.error("Hanya menu dengan status Draft atau Open yang dapat diubah")
                    router.push("/menus")
                    return
                }

                // Fetch recipes and products for dropdown
                const { data: rData } = await supabase.from("recipes").select("id, name").eq("branch_id", menuData.branch_id)
                if (rData) setRecipes(rData)

                const { data: pData } = await supabase.from("products").select("id, name, unit").eq("is_active", true)
                if (pData) setProducts(pData)

                // Set form values
                const formattedItems = menuData.items?.map(i => ({
                    id: i.id,
                    type: (i.recipe_id ? "recipe" : "product") as "recipe" | "product",
                    referenceId: (i.recipe_id || i.product_id) as string,
                    plannedQuantity: Number(i.planned_quantity)
                })) || []

                form.reset({
                    menuDate: new Date(menuData.menu_date).toISOString().split('T')[0],
                    items: formattedItems.length > 0 ? formattedItems : [{ type: "recipe", referenceId: "", plannedQuantity: 1 }]
                })
            } catch (error) {
                toast.error("Terjadi kesalahan saat memuat data")
            } finally {
                setLoading(false)
            }
        }
        fetchInitialData()
    }, [params.id, router, form])

    async function onSubmit(data: MenuFormValues) {
        setSaving(true)
        try {
            const itemsToSubmit = data.items.map(i => ({
                recipeId: i.type === 'recipe' ? i.referenceId : undefined,
                productId: i.type === 'product' ? i.referenceId : undefined,
                plannedQuantity: i.plannedQuantity
            }))

            await updateMenu({
                id: params.id as string,
                menuDate: data.menuDate,
                items: itemsToSubmit,
            })

            toast.success("Jadwal Menu berhasil diperbarui")
            router.push("/menus")
        } catch (error: any) {
            toast.error(error.message || "Gagal memperbarui jadwal menu")
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Edit Jadwal Menu</h1>
                    <p className="text-sm text-muted-foreground">Koreksi rencana menu produksi.</p>
                </div>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Informasi Jadwal Menu</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="menuDate"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Untuk Tanggal (Minimal H-14) <span className="text-destructive">*</span></FormLabel>
                                        <FormControl>
                                            <Input type="date" min={minDateStr} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="rounded-md bg-muted p-4 flex items-start gap-4 text-sm text-muted-foreground">
                                <Calendar className="w-5 h-5 shrink-0" />
                                <p>Ketentuan: Siklus SPPG mengharuskan pembuatan menu dilakukan minimal 14 hari sebelum hari H produksi untuk memberikan waktu Pemasok/Supplier menyanggupi stok bahan baku dan pengiriman yang dibutuhkan.</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <div>
                                <CardTitle>Daftar Menu (Resep & Ekstra Produk)</CardTitle>
                                <CardDescription>Masukkan Resep utama makanan atau Produk ekstra (misal buah-buahan terpisah).</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6 pt-4">
                            {fields.map((field, index) => (
                                <div key={field.id} className="flex gap-4 items-end bg-accent/20 p-4 border rounded-xl">

                                    <FormField
                                        control={form.control}
                                        name={`items.${index}.type`}
                                        render={({ field }) => (
                                            <FormItem className="flex-none basis-[140px]">
                                                <FormLabel>Tipe</FormLabel>
                                                <Select onValueChange={(val) => {
                                                    field.onChange(val)
                                                    form.setValue(`items.${index}.referenceId`, "")
                                                }} defaultValue={field.value} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="bg-background">
                                                            <SelectValue placeholder="Tipe" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="recipe">Resep (Menu)</SelectItem>
                                                        <SelectItem value="product">Produk Lepas</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name={`items.${index}.referenceId`}
                                        render={({ field: selectField }) => {
                                            const currentType = form.watch(`items.${index}.type`)
                                            return (
                                                <FormItem className="flex-1">
                                                    <FormLabel>{currentType === 'recipe' ? 'Pilih Resep Makanan' : 'Pilih Produk / Buah'}</FormLabel>
                                                    <Select onValueChange={selectField.onChange} defaultValue={selectField.value} value={selectField.value}>
                                                        <FormControl>
                                                            <SelectTrigger className="bg-background">
                                                                <SelectValue placeholder={currentType === 'recipe' ? 'Pilih Resep' : 'Pilih Produk'} />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {currentType === 'recipe' ? (
                                                                recipes.length === 0 ? <SelectItem value="empty" disabled>Belum ada Resep</SelectItem> :
                                                                    recipes.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)
                                                            ) : (
                                                                products.length === 0 ? <SelectItem value="empty" disabled>Belum ada Produk</SelectItem> :
                                                                    products.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.unit})</SelectItem>)
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )
                                        }
                                        }
                                    />

                                    <FormField
                                        control={form.control}
                                        name={`items.${index}.plannedQuantity`}
                                        render={({ field }) => (
                                            <FormItem className="flex-none basis-[120px]">
                                                <FormLabel>Porsi / Qty</FormLabel>
                                                <FormControl>
                                                    <Input type="number" min="0.01" step="0.01" className="bg-background" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="flex-none text-destructive hover:text-destructive hover:bg-destructive/10 mb-0.5"
                                        onClick={() => remove(index)}
                                        disabled={fields.length === 1}
                                    >
                                        <Trash2 className="h-5 w-5" />
                                    </Button>
                                </div>
                            ))}

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full flex items-center gap-2 mt-2 border-dashed"
                                onClick={() => append({ type: "recipe", referenceId: "", plannedQuantity: 1 })}
                            >
                                <Plus className="h-4 w-4" /> Tambah Item Menu Lainnya
                            </Button>
                        </CardContent>
                        <CardFooter className="flex justify-between bg-muted/20 border-t pt-6">
                            <Button type="button" variant="ghost" onClick={() => router.back()}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={saving}>
                                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Simpan Perubahan
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            </Form>
        </div>
    )
}
