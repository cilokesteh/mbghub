"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { Asset, AssetTransactionType } from "@/lib/types/database"

export async function updateAssetQuantity(id: string, transactionType: AssetTransactionType, quantity: number, notes?: string) {
    const supabase = await createClient()

    // Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    // Fetch current asset to update numbers safely
    const { data: asset } = await supabase.from("assets").select("*").eq("id", id).single()
    if (!asset) return { error: "Asset not found" }

    let updates: any = {}

    if (transactionType === 'maintenance') {
        updates.quantity_maintenance = Number(asset.quantity_maintenance) + quantity
    } else if (transactionType === 'lost') {
        updates.quantity_lost = Number(asset.quantity_lost) + quantity
    } else if (transactionType === 'disposed') {
        updates.quantity_disposed = Number(asset.quantity_disposed) + quantity
    } else if (transactionType === 'retired') {
        updates.quantity_retired = Number(asset.quantity_retired) + quantity
    } else if (transactionType === 'returned_to_active') {
        // Returned from maintenance
        updates.quantity_maintenance = Math.max(0, Number(asset.quantity_maintenance) - quantity)
    }

    try {
        // 1. Update asset quantities
        const { error: updateError } = await supabase.from("assets").update(updates).eq("id", id)
        if (updateError) throw updateError

        // 2. Log transaction
        const { error: logError } = await supabase.from("asset_transactions").insert({
            asset_id: id,
            transaction_type: transactionType,
            quantity: quantity,
            notes: notes,
            reported_by: user.id
        })
        if (logError) throw logError

        revalidatePath(`/assets/${id}`)
        revalidatePath("/assets")
        return { success: true }
    } catch (err: any) {
        console.error("Update Asset Quantity Error:", err)
        return { error: err.message || "Failed to update asset quantity" }
    }
}

export async function updateAssetDetail(id: string, data: Partial<Asset>) {
    const supabase = await createClient()

    // Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    try {
        const { error } = await supabase.from("assets").update(data).eq("id", id)
        if (error) throw error

        revalidatePath(`/assets/${id}`)
        return { success: true }
    } catch (err: any) {
        console.error("Update Asset Detail Error:", err)
        return { error: err.message || "Failed to update asset detail" }
    }
}
