"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function addProduct(supplierId: string, prevState: any, formData: FormData) {
    const supabase = await createClient()

    const productId = formData.get("productId") as string
    const price = formData.get("price")
    const minOrderQty = formData.get("minOrderQty")
    const maxDailyCapacity = formData.get("maxDailyCapacity")
    const leadTime = formData.get("leadTime")
    const isAvailable = formData.get("isAvailable") === "true"
    const notes = formData.get("notes") as string

    if (!productId) {
        return { error: "Silakan pilih produk" }
    }

    try {
        const { error: insertError } = await supabase.from("supplier_products").insert({
            supplier_id: supplierId,
            product_id: productId,
            price: Number.parseFloat(price as string),
            min_order_qty: Number.parseFloat(minOrderQty as string) || 0,
            max_daily_capacity: maxDailyCapacity ? Number.parseFloat(maxDailyCapacity as string) : null,
            lead_time_hours: Number.parseInt(leadTime as string),
            available: isAvailable,
            notes: notes,
        })

        if (insertError) throw insertError

        revalidatePath(`/suppliers/${supplierId}/products`)
        return { success: true }
    } catch (err: any) {
        return { error: err.message || "Gagal menambahkan produk" }
    }
}

export async function deleteProduct(id: string, supplierId: string) {
    const supabase = await createClient()

    try {
        const { error } = await supabase.from("supplier_products").delete().eq("id", id)

        if (error) throw error

        revalidatePath(`/suppliers/${supplierId}/products`)
        return { success: true }
    } catch (error: any) {
        return { error: error.message || "Gagal menghapus produk" }
    }
}
