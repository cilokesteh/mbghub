"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function getRequests(statusFilter: string = "all", page: number = 1, limit: number = 10) {
    const supabase = await createClient()

    // 1. Get User Role & Branch ID & Organization ID
    const { data: { user } } = await supabase.auth.getUser()
    let userRole = null
    let userBranchId = null
    let userOrganizationId = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile) {
            userRole = profile.role
            if (userRole === "branch") {
                const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
                if (branchUser) {
                    userBranchId = branchUser.branch_id
                }
            } else if (userRole === "organization") {
                const { data: orgUser } = await supabase.from("organization_users").select("organization_id").eq("user_id", user.id).single()
                if (orgUser) {
                    userOrganizationId = orgUser.organization_id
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
      branches!inner (name, organization_id),
      branch_id,
      profiles:created_by (full_name),
      purchase_items (id)
    `, { count: "exact" })
        .order("requested_at", { ascending: false })

    if (statusFilter !== "all") {
        query = query.eq("status", statusFilter)
    }

    // Restriction: Only branch users can see 'draft' requests
    if (userRole === "branch" && userBranchId) {
        query = query.eq("branch_id", userBranchId)
    } else if (userRole === "organization" && userOrganizationId) {
        // Organization users: see all requests from their branches (excluding drafts if needed, but usually org sees drafts too or not?
        // Requirement says "logged-in organization/yayasan can only see purchase requests... assigned by their branch". 
        // Assuming they should act like admin for their sub-branches. 
        // Let's filter by organization_id on the branches relation.
        query = query.eq("branches.organization_id", userOrganizationId)
            .neq("status", "draft") // Usually org level doesn't see drafts until submitted? Let's keep draft hidden unless specified.
    } else {
        query = query.neq("status", "draft")
    }

    const from = (page - 1) * limit
    const to = from + limit - 1

    query = query.range(from, to)

    const { data, count, error } = await query

    if (error) {
        console.error("Fetch requests error:", error)
        return { error: error.message }
    }

    return {
        requests: data || [],
        count: count || 0,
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

export async function getRequestStats() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { total: 0, draft: 0, inProgress: 0, completed: 0, rejected: 0 }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    const userRole = profile?.role
    let userBranchId = null
    let userOrganizationId = null

    if (userRole === "branch") {
        const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
        if (branchUser) userBranchId = branchUser.branch_id
    } else if (userRole === "organization") {
        const { data: orgUser } = await supabase.from("organization_users").select("organization_id").eq("user_id", user.id).single()
        if (orgUser) userOrganizationId = orgUser.organization_id
    }

    let query = supabase.from("purchase_requests").select("status, branch_id, branches!inner(organization_id)")

    if (userRole === "branch" && userBranchId) {
        query = query.eq("branch_id", userBranchId)
    } else if (userRole === "organization" && userOrganizationId) {
        query = query.eq("branches.organization_id", userOrganizationId).neq("status", "draft")
    } else if (userRole !== "admin") {
        // Fallback for unexpected roles if needed, though they shouldn't reach here normally
        query = query.neq("status", "draft")
    }

    const { data: reqs } = await query
    const requests = reqs || []

    return {
        total: requests.length,
        draft: requests.filter((r) => r.status === "draft").length,
        inProgress: requests.filter((r) => ["open", "matched"].includes(r.status)).length,
        completed: requests.filter((r) => ["ordered", "partially_ordered"].includes(r.status)).length,
        rejected: requests.filter((r) => r.status === "rejected").length,
    }
}
