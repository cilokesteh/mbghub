"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export type StockOpnameItemData = {
    product_id: string
    system_qty: number
    physical_qty: number
    variance_qty: number
    reason?: string // 'busuk', 'tumpah', 'penyusutan', 'salah_input', 'lainnya'
}

export async function createStockOpnameSession(
    branchId: string,
    notes: string,
    items: StockOpnameItemData[]
) {
    const supabase = await createClient()
    const { data: userResponse } = await supabase.auth.getUser()
    const userId = userResponse.user?.id

    if (!userId) {
        throw new Error("User must be logged in to create a stock opname session.")
    }

    try {
        // 1. Create Stock Opname Header
        const { data: session, error: sessionError } = await supabase
            .from("stock_opname")
            .insert({
                branch_id: branchId,
                status: "completed", // For now, we go straight to 'completed' as it's a single form submission.
                notes: notes,
                created_by: userId,
                completed_by: userId,
                completed_at: new Date().toISOString()
            })
            .select("id")
            .single()

        if (sessionError || !session) {
            console.error("Error creating stock opname session:", sessionError)
            throw new Error("Gagal membuat sesi stok opname header.")
        }

        // 2. Prepare Items Data
        // Filter out items that have no variance (optional, but good for keeping DB clean if we only want to record discrepancies)
        // For compliance, usually you record EVERYTHING scanned during the session. Let's record all submitted items.
        const itemsToInsert = items.map(item => ({
            stock_opname_id: session.id,
            product_id: item.product_id,
            system_qty: item.system_qty,
            physical_qty: item.physical_qty,
            variance_qty: item.variance_qty,
            reason: item.reason || null,
            // unit_price and variance_value could be calculated here if needed, but for MVP we skip or handle on frontend.
        }))

        // 3. Insert Items
        if (itemsToInsert.length > 0) {
            const { error: itemsError } = await supabase
                .from("stock_opname_items")
                .insert(itemsToInsert)

            if (itemsError) {
                console.error("Error inserting stock opname items:", itemsError)
                throw new Error("Gagal menyisipkan detail barang stok opname.")
            }
        }

        // 4. Update Inventory
        // For every item with a variance, we need to update the inventory table to match the physical count.
        for (const item of items) {
            if (item.variance_qty !== 0) {
                // The physical qty becomes the new system qty.
                await supabase
                    .from("inventories")
                    .update({
                        qty: item.physical_qty,
                        last_updated: new Date().toISOString()
                    })
                    .eq("branch_id", branchId)
                    .eq("product_id", item.product_id)
            }
        }

        revalidatePath("/stock-opname")
        return { success: true, sessionId: session.id }

    } catch (error: any) {
        console.error("Stock opname transaction failed:", error)
        return { success: false, error: error.message }
    }
}
