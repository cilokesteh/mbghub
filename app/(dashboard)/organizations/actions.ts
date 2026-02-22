"use server"

import { createClient } from "@/lib/supabase/server"
import { Organization } from "@/lib/types/database"

export type OrganizationWithRelations = Organization & {
    branches: { count: number }[]
}

export type GetOrganizationsResult = {
    organizations: OrganizationWithRelations[]
    count: number | null
}

export async function getOrganizations(page: number = 1, pageSize: number = 10): Promise<GetOrganizationsResult> {
    const supabase = await createClient()

    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    // Fetch organizations with pagination
    const { data: organizations, count } = await supabase
        .from("organizations")
        .select("*, branches(count)", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(start, end)

    return {
        organizations: (organizations as unknown as OrganizationWithRelations[]) || [],
        count: count || 0,
    }
}

export async function getOrganizationStats() {
    const supabase = await createClient()

    const { data: orgs } = await supabase.from("organizations").select("id, is_active")
    const { data: branches } = await supabase.from("branches").select("id")
    const { data: schools } = await supabase.from("schools").select("id, total_students")

    const total = orgs?.length || 0
    const active = orgs?.filter(o => o.is_active).length || 0

    const totalBranches = branches?.length || 0
    const totalSchools = schools?.length || 0
    const totalStudents = schools?.reduce((acc, s) => acc + (s.total_students || 0), 0) || 0

    return {
        total,
        active,
        totalBranches,
        totalSchools,
        totalStudents
    }
}
