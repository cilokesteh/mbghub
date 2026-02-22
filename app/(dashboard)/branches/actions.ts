"use server"

import { createClient } from "@/lib/supabase/server"
import { Branch } from "@/lib/types/database"

export type GetBranchesResult = {
    branches: Branch[]
    count: number | null
    userCounts: Record<string, number>
    currentUserRole: string | undefined
}

export async function getBranches(page: number = 1, pageSize: number = 10): Promise<GetBranchesResult> {
    const supabase = await createClient()

    // Calculate pagination range
    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    // Fetch user profile to check role
    const {
        data: { user },
    } = await supabase.auth.getUser()

    let organizationId = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile?.role === "organization") {
            const { data: orgUser } = await supabase
                .from("organization_users")
                .select("organization_id")
                .eq("user_id", user.id)
                .single()
            organizationId = orgUser?.organization_id
        }
    }

    // Fetch branches with pagination
    let query = supabase
        .from("branches")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(start, end)

    if (organizationId) {
        query = query.eq("organization_id", organizationId)
    }

    const { data: branches, count } = await query

    // Get user counts per branch
    // Note: Optimally we should only fetch for displayed branches, but keeping simple logic for now
    const { data: userCounts } = await supabase.from("branch_users").select("branch_id")

    const branchUserCounts =
        userCounts?.reduce(
            (acc, entry) => {
                if (entry.branch_id) {
                    acc[entry.branch_id] = (acc[entry.branch_id] || 0) + 1
                }
                return acc
            },
            {} as Record<string, number>,
        ) || {}

    let currentUserRole = undefined
    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        currentUserRole = profile?.role
    }

    return {
        branches: branches || [],
        count: count || 0,
        userCounts: branchUserCounts,
        currentUserRole
    }
}

export async function getBranchStats() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    let query = supabase.from("branches").select("id, is_active")

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

        if (profile?.role === "organization") {
            const { data: orgUser } = await supabase.from("organization_users").select("organization_id").eq("user_id", user.id).single()
            if (!orgUser?.organization_id) return { total: 0, active: 0, totalStaff: 0, avgStaff: 0 }

            query = query.eq("organization_id", orgUser.organization_id)
        }
    }

    const { data: branches } = await query

    const total = branches?.length || 0
    const active = branches?.filter(b => b.is_active).length || 0

    // Get total staff count for these branches
    let totalStaff = 0
    if (branches && branches.length > 0) {
        const branchIds = branches.map(b => b.id)
        const { data: staff } = await supabase.from("branch_users").select("id").in("branch_id", branchIds)
        totalStaff = staff?.length || 0
    }

    const avgStaff = total > 0 ? Math.round(totalStaff / total) : 0

    return { total, active, totalStaff, avgStaff }
}
