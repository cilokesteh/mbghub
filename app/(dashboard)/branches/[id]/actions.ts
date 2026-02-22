"use server"

import { createClient } from "@/lib/supabase/server"
import { Branch, School, Profile } from "@/lib/types/database"

export type GetBranchDetailsResult = {
    branch: Branch
    schools: School[]
    orderCount: number
    requestCount: number
    currentUserRole: string | undefined
}

export type BranchDetailsError = {
    error: string
    code: "NOT_FOUND" | "UNAUTHORIZED" | "SERVER_ERROR"
}

export async function getBranchDetails(id: string): Promise<GetBranchDetailsResult | BranchDetailsError> {
    const supabase = await createClient()

    // Fetch branch first to see if it exists
    const { data: branch, error: branchError } = await supabase.from("branches").select("*").eq("id", id).single()

    if (branchError || !branch) {
        return { error: "Branch not found", code: "NOT_FOUND" }
    }

    // Ownership check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { error: "Unauthorized", code: "UNAUTHORIZED" }
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    if (profile?.role === "organization") {
        const { data: orgUser } = await supabase
            .from("organization_users")
            .select("organization_id")
            .eq("user_id", user.id)
            .single()

        if (branch.organization_id !== orgUser?.organization_id) {
            return { error: "Unauthorized access to branch", code: "UNAUTHORIZED" }
        }
    }

    // Fetch related data
    const [{ data: schools }, { count: orderCount }, { count: requestCount }] = await Promise.all([
        supabase.from("schools").select("*").eq("branch_id", id).order("name"),
        supabase.from("orders").select("*", { count: "exact", head: true }).eq("branch_id", id),
        supabase.from("purchase_requests").select("*", { count: "exact", head: true }).eq("branch_id", id),
    ])

    return {
        branch,
        schools: schools || [],
        orderCount: orderCount || 0,
        requestCount: requestCount || 0,
        currentUserRole: profile?.role,
    }
}

export async function getUnlinkedSchools() {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("schools")
        .select("*")
        .is("branch_id", null)
        .order("name")

    if (error) {
        console.error("Failed to fetch unlinked schools:", error)
        return { error: "Gagal mengambil data sekolah yang tersedia", data: null }
    }

    return { data, error: null }
}

export async function linkSchool(branchId: string, _prevState: any, formData: FormData) {
    const supabase = await createClient()
    const schoolId = formData.get("schoolId") as string

    if (!schoolId) {
        return { error: "Silakan pilih sekolah", success: false }
    }

    const { error } = await supabase
        .from("schools")
        .update({ branch_id: branchId })
        .eq("id", schoolId)

    if (error) {
        console.error("Failed to link school:", error)
        return { error: "Gagal menautkan sekolah", success: false }
    }

    return { success: true, error: null }
}

export async function unlinkSchool(schoolId: string, _prevState: any) {
    const supabase = await createClient()

    const { error } = await supabase
        .from("schools")
        .update({ branch_id: null })
        .eq("id", schoolId)

    if (error) {
        console.error("Failed to unlink school:", error)
        return { error: "Gagal menghapus tautan sekolah", success: false }
    }

    return { success: true, error: null }
}
