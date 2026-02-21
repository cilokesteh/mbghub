"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

export async function getSupplierProduct(supplierProductId: string, supplierId: string) {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("supplier_products")
        .select(`
            *,
            product:products(name, unit)
        `)
        .eq("id", supplierProductId)
        .eq("supplier_id", supplierId)
        .single()

    if (error) {
        return { error: "Gagal memuat data produk supplier" }
    }

    return { data }
}

export async function updateSupplierProduct(supplierProductId: string, supplierId: string, prevState: any, formData: FormData) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin" && profile?.role !== "supplier") return { error: "Permission denied" }

    const price = formData.get("price")
    const minOrderQty = formData.get("minOrderQty")
    const maxDailyCapacity = formData.get("maxDailyCapacity")
    const leadTime = formData.get("leadTime")
    const isAvailable = formData.get("isAvailable") === "true"
    const notes = formData.get("notes")

    try {
        const { error: updateError } = await supabase
            .from("supplier_products")
            .update({
                price: Number.parseFloat(price as string),
                min_order_qty: Number.parseFloat(minOrderQty as string) || 0,
                max_daily_capacity: maxDailyCapacity ? Number.parseFloat(maxDailyCapacity as string) : null,
                lead_time_hours: Number.parseInt(leadTime as string),
                available: isAvailable,
                notes: notes,
                updated_at: new Date().toISOString(),
            })
            .eq("id", supplierProductId)
            // Ensure we are updating the product belonging to this supplier, for extra safety although ID should be unique
            .eq("supplier_id", supplierId)

        if (updateError) throw updateError

    } catch (err: any) {
        return { error: err.message || "Gagal memperbarui produk supplier" }
    }

    revalidatePath(`/suppliers/${supplierId}/products`)
    redirect(`/suppliers/${supplierId}/products`)
}
