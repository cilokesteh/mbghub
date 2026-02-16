"use server"

import { createClient } from "@/lib/supabase/server"
import { School } from "@/lib/types/database"

export type SchoolWithBranch = School & {
    branches: { name: string } | null
}

export type GetSchoolsResult = {
    schools: SchoolWithBranch[]
    count: number | null
}

export async function getSchools(page: number = 1, pageSize: number = 9): Promise<GetSchoolsResult> {
    const supabase = await createClient()

    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    // Fetch user profile to check role
    const { data: { user } } = await supabase.auth.getUser()
    let branchId = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile?.role === "branch") {
            const { data: branchUser } = await supabase
                .from("branch_users")
                .select("branch_id")
                .eq("user_id", user.id)
                .single()

            // If user is a branch user but has no assigned branch, return empty list
            if (!branchUser?.branch_id) {
                return {
                    schools: [],
                    count: 0
                }
            }

            branchId = branchUser.branch_id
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
    }
}
