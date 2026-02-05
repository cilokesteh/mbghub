"use server"

import { createClient } from "@/lib/supabase/server"

export async function getRequests(statusFilter: string = "all", search: string = "") {
    const supabase = await createClient()

    // 1. Get User Role
    const { data: { user } } = await supabase.auth.getUser()
    let userRole = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        userRole = profile?.role
    }

    // 2. Fetch Requests
    let query = supabase
        .from("purchase_requests")
        .select(`
      id,
      status,
      requested_at,
      needed_by,
      notes,
      total_estimated_amount,
      branches (name),
      profiles:created_by (full_name),
      purchase_items (id)
    `)
        .order("requested_at", { ascending: false })

    if (statusFilter !== "all") {
        query = query.eq("status", statusFilter)
    }

    const { data, error } = await query

    if (error) {
        console.error("Fetch requests error:", error)
        return { error: error.message }
    }

    // Optional: Filter by search on server side if needed, 
    // but existing client code does client-side filtering on names.
    // We'll return the raw data and let client filter for now to match behavior, 
    // or we could implement basic search here. 
    // Given the complexity of searching related tables (branches.name, profiles.full_name) 
    // in Supabase without full text search setup or multiple queries, 
    // we will keep returning the list and let client filter if it's not too large.
    // However, for scalability, server-side search is better, but requires more complex query or view.
    // Stick to current behavior for refactor parity.

    return {
        requests: data || [],
        userRole
    }
}
