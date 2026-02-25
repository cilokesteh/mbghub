"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useFieldArray } from "react-hook-form"
import * as z from "zod"
import { Loader2, Plus, Trash2, ChevronLeft, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { createRecipe } from "../actions"

const recipeFormSchema = z.object({
    name: z.string().min(2, { message: "Nama resep minimal 2 karakter." }),
    description: z.string().optional(),
    items: z.array(
        z.object({
            productId: z.string().min(1, { message: "Pilih produk/bahan baku." }),
            grossQty: z.coerce.number().min(0.01, { message: "Kuantitas kotor harus lebih dari 0." }),
            netQty: z.coerce.number().min(0.01, { message: "Kuantitas bersih harus lebih dari 0." }),
        })
    ).min(1, { message: "Minimal harus ada 1 bahan baku." }),
})

type RecipeFormValues = z.infer<typeof recipeFormSchema>

export default function NewRecipePage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [products, setProducts] = useState<any[]>([])
    const [branchId, setBranchId] = useState<string | null>(null)

    const form = useForm<RecipeFormValues>({
        resolver: zodResolver(recipeFormSchema),
        defaultValues: {
            name: "",
            description: "",
            items: [{ productId: "", grossQty: 0, netQty: 0 }],
        },
    })

    const { fields, append, remove } = useFieldArray({
        name: "items",
        control: form.control,
    })

    useEffect(() => {
        async function loadInitialData() {
            try {
                const supabase = createClient()

                // 1. Get user and profile branch ID
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) return

                const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

                let bId = null;
                if (profile?.role === "branch" || profile?.role === "sppg" || profile?.role === "organization") {
                    const { data: branchUser } = await supabase
                        .from(profile.role === "organization" ? "organization_users" : "branch_users")
                        .select(profile.role === "organization" ? "organization_id" : "branch_id")
                        .eq("user_id", user.id)
                        .single()
                    bId = (branchUser as any)?.branch_id || (branchUser as any)?.organization_id;
                    if (profile.role === "organization") {
                        const { data: b } = await supabase.from('branches').select('id').eq('organization_id', bId).limit(1).single()
                        bId = b?.id
                    }
                }
                if (!bId && profile?.role === 'admin') {
                    const { data: b } = await supabase.from('branches').select('id').limit(1).single()
                    bId = b?.id
                }
                setBranchId(bId)

                // 2. Load available products (ingredients)
                const { data: productsData } = await supabase
                    .from("products")
                    .select("id, name, unit")
                    .eq("is_active", true)
                    .order("name")

                if (productsData) {
                    setProducts(productsData)
                }
            } catch (error) {
                console.error("Failed to load initial data", error)
                toast.error("Gagal memuat data awal")
            }
        }
        loadInitialData()
    }, [])

    async function onSubmit(data: RecipeFormValues) {
        if (!branchId) {
            toast.error("SPPG/Branch ID tidak ditemukan.")
            return
        }

        setLoading(true)
        try {
            await createRecipe({
                branchId,
                name: data.name,
                description: data.description,
                items: data.items,
            })
            toast.success("Resep berhasil dibuat")
            router.push("/recipes")
        } catch (error: any) {
            toast.error(error.message || "Gagal membuat resep")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight">Buat Resep Baru</h1>
                    <p className="text-sm text-muted-foreground">Isi detail menu dan komposisi bahan pokok (BOM) per 1 Porsi (PAX).</p>
                </div>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Informasi Dasar</CardTitle>
                            <CardDescription>Masukkan nama dan deskripsi resep singkat.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Nama Resep</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Contoh: Nasi Goreng Spesial" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Deskripsi Lengkap (Opsional)</FormLabel>
                                        <FormControl>
                                            <Textarea placeholder="Cara memasak, atau catatan khusus resep..." className="min-h-[100px]" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-4">
                            <div>
                                <CardTitle>Komposisi Bahan Pokok (Untuk 1 Porsi)</CardTitle>
                                <CardDescription>Pilih produk dan tentukan berat kotor dan berat bersih.</CardDescription>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-0"
                                onClick={() => append({ productId: "", grossQty: 0, netQty: 0 })}
                            >
                                <Plus className="mr-2 h-4 w-4" /> Tambah Bahan
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {fields.length === 0 && (
                                <div className="text-center py-6 text-muted-foreground bg-muted/20 border border-dashed rounded-md">
                                    Belum ada bahan baku ditambahkan.
                                </div>
                            )}
                            {fields.map((field, index) => (
                                <div key={field.id} className="grid grid-cols-[1fr_120px_120px_auto] items-start gap-4 p-4 border rounded-md bg-muted/10">
                                    <FormField
                                        control={form.control}
                                        name={`items.${index}.productId`}
                                        render={({ field: selectField }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Produk Bahan Baku</FormLabel>
                                                <Select onValueChange={selectField.onChange} defaultValue={selectField.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="bg-background">
                                                            <SelectValue placeholder="Pilih produk..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {products.map((p) => (
                                                            <SelectItem key={p.id} value={p.id}>
                                                                {p.name} ({p.unit})
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name={`items.${index}.grossQty`}
                                        render={({ field: inputField }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Berat Kotor</FormLabel>
                                                <FormControl>
                                                    <Input type="number" step="0.01" className="bg-background" {...inputField} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name={`items.${index}.netQty`}
                                        render={({ field: inputField }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Berat Bersih</FormLabel>
                                                <FormControl>
                                                    <Input type="number" step="0.01" className="bg-background" {...inputField} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <div className="pt-7">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="text-destructive hover:bg-destructive/10"
                                            onClick={() => remove(index)}
                                            disabled={fields.length === 1}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}

                            {form.formState.errors.items?.root && (
                                <p className="text-sm font-medium text-destructive mt-2">{form.formState.errors.items.root.message}</p>
                            )}
                        </CardContent>
                        <CardFooter className="bg-muted/30 border-t py-4">
                            <Button type="submit" className="w-full sm:w-auto ml-auto" disabled={loading || !branchId}>
                                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Simpan Resep
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            </Form>
        </div>
    )
}
