"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

export type RequestItem = {
    product_id: string
    qty: number
    unit: string
}

export async function getRequest(requestId: string) {
    const supabase = await createClient()

    // 1. Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    // 2. Fetch Request
    const { data: request, error } = await supabase
        .from("purchase_requests")
        .select(`
            id,
            request_number,
            branch_id,
            status,
            needed_by,
            notes,
            created_by,
            purchase_items (
                id,
                product_id,
                qty,
                unit,
                products (
                    name
                )
            )
        `)
        .eq("id", requestId)
        .single()

    if (error || !request) return { error: "Request not found" }

    // 3. Permission Check
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    if (profile?.role === "branch") {
        const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
        if (branchUser?.branch_id !== request.branch_id) {
            return { error: "Unauthorized access to this branch's request" }
        }
    } else if (profile?.role !== "admin") {
        return { error: "Unauthorized role" }
    }

    // 4. Status Check
    if (request.status !== "draft") {
        return { error: "Only draft requests can be edited" }
    }

    // 5. Fetch Metadata (Products, Branches)
    // We reuse the logic from new/actions or just fetch what we need here
    const [branchRes, productRes] = await Promise.all([
        supabase.from("branches").select("id, name").eq("is_active", true).order("name"),
        supabase.from("products").select("id, name, sku, unit").eq("is_active", true).order("name"),
    ])

    return {
        request,
        branches: branchRes.data || [],
        products: productRes.data || [],
        userRole: profile?.role
    }
}

export async function updateRequest(requestId: string, branchId: string, neededBy: string | null, notes: string | null, items: RequestItem[], status: "open" | "draft") {
    const supabase = await createClient()

    // 1. Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    // 2. Validate current status
    const { data: currentRequest } = await supabase
        .from("purchase_requests")
        .select("status, branch_id")
        .eq("id", requestId)
        .single()

    if (!currentRequest) return { error: "Request not found" }
    if (currentRequest.status !== "draft") return { error: "Cannot edit non-draft request" }

    // 3. Update Request Header
    const { error: updateError } = await supabase
        .from("purchase_requests")
        .update({
            branch_id: branchId,
            needed_by: neededBy || null,
            notes: notes || null,
            status: status,
            updated_at: new Date().toISOString()
        })
        .eq("id", requestId)

    if (updateError) return { error: updateError.message }

    // 4. Update Items (Delete + Insert)
    // Transaction-like safety would be ideal, but Supabase via REST doesn't support transactions easily without RPC.
    // Given the "draft" nature and user instruction, raw delete+insert is acceptable.

    // Delete existing
    const { error: deleteError } = await supabase
        .from("purchase_items")
        .delete()
        .eq("purchase_request_id", requestId)

    if (deleteError) return { error: "Failed to clear old items" }

    // Insert new
    if (items.length > 0) {
        const itemsToInsert = items.map((item) => ({
            purchase_request_id: requestId,
            product_id: item.product_id,
            qty: item.qty,
            unit: item.unit,
        }))

        const { error: insertError } = await supabase.from("purchase_items").insert(itemsToInsert)
        if (insertError) return { error: "Failed to insert new items" }
    }

    revalidatePath("/requests")
    revalidatePath(`/requests/${requestId}`)

    return { success: true }
}
