"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

const productSchema = z.object({
    name: z.string().min(1, "Nama Produk harus diisi"),
    sku: z.string().optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    unit: z.string().min(1, "Satuan harus diisi"),
    perishability_score: z.coerce.number().min(1).max(10),
    is_active: z.boolean().default(true),
})

export async function getProduct(id: string) {
    const supabase = await createClient()
    const { data: product, error } = await supabase.from("products").select("*").eq("id", id).single()

    if (error || !product) {
        return { error: "Product not found" }
    }

    return { product }
}

export async function updateProduct(id: string, prevState: any, formData: FormData) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin") return { error: "Permission denied" }

    const rawData = {
        name: formData.get("name"),
        sku: formData.get("sku"),
        description: formData.get("description"),
        category: formData.get("category"),
        unit: formData.get("unit"),
        perishability_score: formData.get("perishability_score"),
        is_active: formData.get("is_active") === "true",
    }

    const validationResult = productSchema.safeParse(rawData)

    if (!validationResult.success) {
        return { error: validationResult.error.errors[0].message }
    }

    const data = validationResult.data

    try {
        const { error: updateError } = await supabase
            .from("products")
            .update({
                name: data.name,
                sku: data.sku || null,
                description: data.description || null,
                category: data.category || null,
                unit: data.unit,
                perishability_score: data.perishability_score,
                is_active: data.is_active,
                updated_at: new Date().toISOString(),
            })
            .eq("id", id)

        if (updateError) {
            console.error("Update Product Error:", updateError)
            return { error: updateError.message }
        }

    } catch (err: any) {
        return { error: err.message || "Gagal memperbarui produk" }
    }

    revalidatePath("/products")
    revalidatePath(`/products/${id}`)
    redirect(`/products/${id}`)
}

export async function deleteProduct(id: string) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin") return { error: "Permission denied" }
    const { error } = await supabase.from("products").delete().eq("id", id)

    if (error) {
        return { error: error.message }
    }

    revalidatePath("/products")
    redirect("/products")
}
