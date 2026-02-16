"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function getRequests(statusFilter: string = "all", search: string = "") {
    const supabase = await createClient()

    // 1. Get User Role & Branch ID
    const { data: { user } } = await supabase.auth.getUser()
    let userRole = null
    let userBranchId = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile) {
            userRole = profile.role
            if (userRole === "branch") {
                const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
                if (branchUser) {
                    userBranchId = branchUser.branch_id
                }
            }
        }
    }

    // 2. Fetch Requests
    let query = supabase
        .from("purchase_requests")
        .select(`
      id,
      request_number,
      status,
      requested_at,
      needed_by,
      notes,
      total_estimated_amount,
      branches (name),
      branch_id,
      profiles:created_by (full_name),
      purchase_items (id)
    `)
        .order("requested_at", { ascending: false })

    if (statusFilter !== "all") {
        query = query.eq("status", statusFilter)
    }

    // Restriction: Only branch users can see 'draft' requests
    if (userRole === "branch" && userBranchId) {
        query = query.eq("branch_id", userBranchId)
    } else {
        query = query.neq("status", "draft")
    }

    const { data, error } = await query

    if (error) {
        console.error("Fetch requests error:", error)
        return { error: error.message }
    }

    return {
        requests: data || [],
        userRole,
        userBranchId
    }
}

export async function cancelRequest(requestId: string) {
    const supabase = await createClient()

    // 1. Auth & Role Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (!profile) return { error: "Profile not found" }

    const userRole = profile.role
    let userBranchId = null

    if (userRole === "branch") {
        const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
        if (branchUser) userBranchId = branchUser.branch_id
    }

    // 2. Get Request
    const { data: request, error: fetchError } = await supabase
        .from("purchase_requests")
        .select("status, branch_id")
        .eq("id", requestId)
        .single()

    if (fetchError || !request) return { error: "Request not found" }

    // 3. Permission Check
    // Admin can cancel anything (implied, or restrict if needed?). Requirement says "only logged user with that branch".
    // Let's interpret: Admin CAN, Branch user MUST match branch_id.

    if (userRole !== "admin") {
        if (userRole !== "branch") {
            return { error: "Unauthorized role" }
        }
        if (request.branch_id !== userBranchId) {
            return { error: "You can only cancel requests for your own branch" }
        }
    }

    // 4. Status Check
    // "request has not been change to order". 
    // Statuses that imply order: ordered, dispatched, delivered, received.
    // Cancellable statuses: open, draft, matched? 
    // Let's block if it is in the "advanced" stages.
    const nonCancellableStatuses = ["ordered", "dispatched", "delivered", "received", "cancelled", "rejected"]

    if (nonCancellableStatuses.includes(request.status)) {
        return { error: `Cannot cancel request with status: ${request.status}` }
    }

    // 5. Update Status
    const { error: updateError } = await supabase
        .from("purchase_requests")
        .update({ status: "cancelled" })
        .eq("id", requestId)

    if (updateError) return { error: updateError.message }

    revalidatePath("/requests")
    return { success: true }
}
