"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

export async function getInitialData() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: "User not authenticated" }
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    let userRole = null
    let userBranchId = null

    if (profile) {
        userRole = profile.role
        // Restriction: Only 'admin' and 'branch' can access
        if (userRole !== 'admin' && userRole !== 'branch') {
            return { error: "Unauthorized access" }
        }

        if (profile.role === "branch") {
            const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
            if (branchUser) {
                userBranchId = branchUser.branch_id
            }
        }
    } else {
        return { error: "Profile not found" }
    }

    const [branchRes, productRes] = await Promise.all([
        supabase.from("branches").select("id, name").eq("is_active", true).order("name"),
        supabase.from("products").select("id, name, sku, unit").eq("is_active", true).order("name"),
    ])

    return {
        userRole,
        userBranchId,
        branches: branchRes.data || [],
        products: productRes.data || []
    }
}

export type RequestItem = {
    product_id: string
    qty: number
    unit: string
}

export async function createPurchaseRequest(branchIdInput: string, neededBy: string | null, notes: string | null, items: RequestItem[], status: "open" | "draft" = "open") {
    const supabase = await createClient()

    // 1. Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { error: "Unauthorized" }
    }

    // 2. Role Check
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (!profile) return { error: "Profile not found" }

    if (profile.role !== 'admin' && profile.role !== 'branch') {
        return { error: "Unauthorized access" }
    }

    let finalBranchId = branchIdInput

    // 3. Force Branch ID for 'branch' role
    if (profile.role === "branch") {
        const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
        if (!branchUser) {
            return { error: "User is not associated with any branch" }
        }
        finalBranchId = branchUser.branch_id
    }

    if (!finalBranchId) {
        return { error: "Branch ID is required" }
    }

    if (!items || items.length === 0) {
        return { error: "Items are required" }
    }

    try {
        // 4. Create Purchase Request
        const { data: request, error: requestError } = await supabase
            .from("purchase_requests")
            .insert({
                branch_id: finalBranchId,
                created_by: user.id,
                status: status,
                needed_by: neededBy || null,
                notes: notes || null,
            })
            .select("id")
            .single()

        if (requestError) throw requestError

        // 5. Add Items
        const itemsToInsert = items.map((item) => ({
            purchase_request_id: request.id,
            product_id: item.product_id,
            qty: item.qty,
            unit: item.unit,
        }))

        const { error: itemsError } = await supabase.from("purchase_items").insert(itemsToInsert)

        if (itemsError) throw itemsError

        revalidatePath("/requests")
        return { success: true, requestId: request.id }

    } catch (err: any) {
        console.error("Create Request Error:", err)
        return { error: err.message || "Gagal membuat permintaan" }
    }
}
