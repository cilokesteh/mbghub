"use server"

import { createClient } from "@/lib/supabase/server"
import { School } from "@/lib/types/database"

export type SchoolWithBranch = School & {
    branches: { name: string } | null
}

export type GetSchoolsResult = {
    schools: SchoolWithBranch[]
    count: number | null
    currentUserRole: string | undefined
}

export async function getSchools(page: number = 1, pageSize: number = 10): Promise<GetSchoolsResult> {
    const supabase = await createClient()

    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    // Fetch user profile to check role
    const { data: { user } } = await supabase.auth.getUser()
    let branchId = null
    let currentUserRole = undefined

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        currentUserRole = profile?.role

        if (currentUserRole === "branch") {
            const { data: branchUser } = await supabase
                .from("branch_users")
                .select("branch_id")
                .eq("user_id", user.id)
                .single()

            // If user is a branch user but has no assigned branch, return empty list
            if (!branchUser?.branch_id) {
                return {
                    schools: [],
                    count: 0,
                    currentUserRole
                }
            }

            branchId = branchUser.branch_id
        } else if (currentUserRole === "organization") {
            // Get organization ID
            const { data: orgUser } = await supabase
                .from("organization_users")
                .select("organization_id")
                .eq("user_id", user.id)
                .single()

            if (!orgUser?.organization_id) {
                return {
                    schools: [],
                    count: 0,
                    currentUserRole
                }
            }

            // Get all branches for this organization
            const { data: branches } = await supabase
                .from("branches")
                .select("id")
                .eq("organization_id", orgUser.organization_id)

            if (!branches || branches.length === 0) {
                return {
                    schools: [],
                    count: 0,
                    currentUserRole
                }
            }

            // We'll use these branch IDs to filter the query
            const branchIds = branches.map(b => b.id)

            // Fetch schools with pagination, filtered by branch IDs
            const { data: schools, count } = await supabase
                .from("schools")
                .select("*, branches(name)", { count: "exact" })
                .in("branch_id", branchIds)
                .order("created_at", { ascending: false })
                .range(start, end)

            return {
                schools: (schools as unknown as SchoolWithBranch[]) || [],
                count: count || 0,
                currentUserRole
            }
        }
    }

    // Fetch schools with pagination
    let query = supabase
        .from("schools")
        .select("*, branches(name)", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(start, end)

    if (branchId) {
        query = query.eq("branch_id", branchId)
    }

    const { data: schools, count } = await query

    return {
        schools: (schools as unknown as SchoolWithBranch[]) || [],
        count: count || 0,
        currentUserRole
    }
}

export async function getSchoolStats() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    let query = supabase.from("schools").select("is_active, total_students")

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

        if (profile?.role === "branch") {
            const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
            if (!branchUser?.branch_id) return { total: 0, active: 0, totalStudents: 0, avgStudents: 0 }

            query = query.eq("branch_id", branchUser.branch_id)
        } else if (profile?.role === "organization") {
            const { data: orgUser } = await supabase.from("organization_users").select("organization_id").eq("user_id", user.id).single()
            if (!orgUser?.organization_id) return { total: 0, active: 0, totalStudents: 0, avgStudents: 0 }

            const { data: branches } = await supabase.from("branches").select("id").eq("organization_id", orgUser.organization_id)
            if (!branches || branches.length === 0) return { total: 0, active: 0, totalStudents: 0, avgStudents: 0 }

            const branchIds = branches.map(b => b.id)
            query = query.in("branch_id", branchIds)
        }
    }

    const { data } = await query

    const total = data?.length || 0
    const active = data?.filter(s => s.is_active).length || 0
    const totalStudents = data?.reduce((acc, s) => acc + (s.total_students || 0), 0) || 0
    const avgStudents = total > 0 ? Math.round(totalStudents / total) : 0

    return { total, active, totalStudents, avgStudents }
}
