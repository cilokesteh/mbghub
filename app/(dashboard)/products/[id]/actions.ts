"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function assignSupplier(purchaseItemId: string, supplierId: string) {
    const supabase = await createClient()

    // 1. Authenticate
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { error: "Unauthorized" }
    }

    // 2. Update purchase_item
    const { error } = await supabase
        .from("purchase_items")
        .update({ preferred_supplier_id: supplierId })
        .eq("id", purchaseItemId)

    if (error) {
        return { error: error.message }
    }

    // 3. Revalidate
    // We don't know the request ID here without fetching it, but we can try to revalidate the general requests page
    // or arguably we should just return success and let client handle navigation/refresh.
    // If we want to revalidate the specific request page, we'd need to fetch the request ID first.

    // Let's fetch the request ID to be precise with revalidation
    const { data: item } = await supabase
        .from("purchase_items")
        .select("purchase_request_id")
        .eq("id", purchaseItemId)
        .single()

    if (item) {
        revalidatePath(`/requests/${item.purchase_request_id}`)
    }

    return { success: true }
}
