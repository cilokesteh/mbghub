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

export async function getUnlinkedBranches() {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("branches")
        .select("*")
        .is("organization_id", null)
        .order("name")

    if (error) {
        console.error("Failed to fetch unlinked branches:", error)
        return { error: "Gagal mengambil data SPPG yang tersedia", data: null }
    }

    return { data, error: null }
}

export async function linkBranch(organizationId: string, _prevState: any, formData: FormData) {
    const supabase = await createClient()
    const branchId = formData.get("branchId") as string

    if (!branchId) {
        return { error: "Silakan pilih SPPG", success: false }
    }

    const { error } = await supabase
        .from("branches")
        .update({ organization_id: organizationId })
        .eq("id", branchId)

    if (error) {
        console.error("Failed to link branch:", error)
        return { error: "Gagal menautkan SPPG", success: false }
    }

    return { success: true, error: null }
}

export async function unlinkBranch(branchId: string, _prevState: any) {
    const supabase = await createClient()

    const { error } = await supabase
        .from("branches")
        .update({ organization_id: null })
        .eq("id", branchId)

    if (error) {
        console.error("Failed to unlink branch:", error)
        return { error: "Gagal menghapus tautan SPPG", success: false }
    }

    return { success: true, error: null }
}
