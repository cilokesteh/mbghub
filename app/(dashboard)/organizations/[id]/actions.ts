"use server"

import { createClient } from "@/lib/supabase/server"
import { Organization, Branch } from "@/lib/types/database"

export type GetOrganizationDetailsResult = {
    organization: Organization
    branches: Branch[]
    currentUserRole: string | undefined
}

export type OrganizationDetailsError = {
    error: string
    code: "NOT_FOUND" | "UNAUTHORIZED"
}

export async function getOrganizationDetails(id: string): Promise<GetOrganizationDetailsResult | OrganizationDetailsError> {
    const supabase = await createClient()

    // Fetch organization first
    const { data: organization, error: orgError } = await supabase.from("organizations").select("*").eq("id", id).single()

    if (orgError || !organization) {
        return { error: "Organization not found", code: "NOT_FOUND" }
    }

    // Ownership check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { error: "User not authenticated", code: "UNAUTHORIZED" }
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    // Fetch related branches (SPPG)
    const { data: branches } = await supabase
        .from("branches")
        .select("*")
        .eq("organization_id", id)

    return {
        organization,
        branches: branches || [],
        currentUserRole: profile?.role,
    }
}
