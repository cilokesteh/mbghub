"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { Asset, AssetTransaction, AssetTransactionType } from "@/lib/types/database"

export async function getAssetStats(branchId?: string) {
    const supabase = await createClient()

    let query = supabase.from("assets").select("purchase_price, quantity, quantity_lost, quantity_disposed, quantity_retired, quantity_maintenance")
    if (branchId) query = query.eq("branch_id", branchId)

    const { data: assets, error } = await query

    if (error) {
        console.error("Error fetching asset stats:", error)
        return { totalAssets: 0, totalValue: 0, activeValue: 0, activeQuantity: 0, maintenanceQuantity: 0 }
    }

    let totalAssets = assets?.length || 0
    let totalValue = 0
    let activeValue = 0
    let activeQuantity = 0
    let maintenanceQuantity = 0

    assets?.forEach(asset => {
        const itemTotalValue = Number(asset.purchase_price) * Number(asset.quantity)
        totalValue += itemTotalValue

        const currentActiveQty = Number(asset.quantity) - Number(asset.quantity_lost) - Number(asset.quantity_disposed) - Number(asset.quantity_retired) - Number(asset.quantity_maintenance)

        activeQuantity += currentActiveQty
        maintenanceQuantity += Number(asset.quantity_maintenance)
        activeValue += Number(asset.purchase_price) * currentActiveQty
        // A more advanced calculation would apply depreciation to the activeValue here
    })

    return { totalAssets, totalValue, activeValue, activeQuantity, maintenanceQuantity }
}

export async function getAssets(branchId?: string, page = 1, limit = 10, search = "") {
    const supabase = await createClient()
    const from = (page - 1) * limit
    const to = from + limit - 1

    let query = supabase
        .from("assets")
        .select(`
            *,
            profiles!assets_created_by_fkey(id, full_name)
        `, { count: "exact" })

    if (branchId) query = query.eq("branch_id", branchId)
    // For text search on name or asset_number natively, we could use or()
    if (search) {
        query = query.or(`name.ilike.%${search}%,asset_number.ilike.%${search}%`)
    }

    const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range(from, to)

    if (error) {
        console.error("Error fetching assets:", error)
        return { items: [], count: 0 }
    }

    const items = (data as any[]).map(item => ({
        ...item,
        creator: Array.isArray(item.profiles) ? item.profiles[0] : item.profiles
    }))

    return { items, count: count || 0 }
}

export async function getAssetById(id: string) {
    const supabase = await createClient()
    const { data: asset, error } = await supabase
        .from("assets")
        .select(`
            *,
            profiles!assets_created_by_fkey(id, full_name),
            asset_transactions(id, transaction_type, quantity, notes, created_at, profiles!asset_transactions_reported_by_fkey(id, full_name))
        `)
        .eq("id", id)
        .single()

    if (error || !asset) {
        console.error("Error fetching asset details:", error)
        return null
    }

    return {
        ...asset,
        creator: asset.profiles,
        transactions: asset.asset_transactions
    }
}

export async function createAsset(formData: Partial<Asset>) {
    const supabase = await createClient()

    // Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    try {
        const { error } = await supabase.from("assets").insert({
            ...formData,
            created_by: user.id
        })

        if (error) throw error

        revalidatePath("/assets")
        return { success: true }
    } catch (err: any) {
        console.error("Create Asset Error:", err)
        return { error: err.message || "Failed to create asset" }
    }
}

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
