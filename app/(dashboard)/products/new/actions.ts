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

export async function createProduct(prevState: any, formData: FormData) {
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
        is_active: true, // Default to true on creation as per original code
    }

    const validationResult = productSchema.safeParse(rawData)

    if (!validationResult.success) {
        return { error: validationResult.error.errors[0].message }
    }

    const data = validationResult.data

    try {
        const { error: insertError } = await supabase.from("products").insert({
            name: data.name,
            sku: data.sku || null,
            description: data.description || null,
            category: data.category || null,
            unit: data.unit,
            perishability_score: data.perishability_score,
            is_active: data.is_active,
        })

        if (insertError) {
            console.error("Insert Product Error:", insertError)
            return { error: insertError.message }
        }

    } catch (err: any) {
        return { error: err.message || "Gagal membuat produk" }
    }

    revalidatePath("/products")
    redirect("/products")
}
