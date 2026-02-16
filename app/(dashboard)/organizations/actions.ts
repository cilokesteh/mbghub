"use server"

import { createClient } from "@/lib/supabase/server"
import { Organization } from "@/lib/types/database"

export type GetOrganizationsResult = {
    organizations: Organization[]
    count: number | null
}

export async function getOrganizations(page: number = 1, pageSize: number = 9): Promise<GetOrganizationsResult> {
    const supabase = await createClient()

    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    // Fetch organizations with pagination
    const { data: organizations, count } = await supabase
        .from("organizations")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(start, end)

    return {
        organizations: organizations || [],
        count: count || 0,
    }
}
