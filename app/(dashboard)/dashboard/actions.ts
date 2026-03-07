"use server"

import { createClient } from "@/lib/supabase/server"
import { Order, Profile } from "@/lib/types/database"

export type DashboardStats = {
    branchCount: number
    supplierCount: number
    pendingOrderCount: number
    openRequestCount: number
}

export type DashboardDataResult = {
    redirectPath?: string
    profile?: Profile
    stats?: DashboardStats
    recentOrders?: Order[]
    error?: string
}

export async function getDashboardData(): Promise<DashboardDataResult> {
    const supabase = await createClient()

    // Check user and role first for redirection
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { redirectPath: "/login" }
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single()

    if (profile?.role === "supplier") {
        const { data: supplierUser } = await supabase
            .from("supplier_users")
            .select("supplier_id")
            .eq("user_id", user.id)
            .single()

        if (supplierUser) {
            return { redirectPath: `/suppliers/${supplierUser.supplier_id}` }
        } else {
            return { redirectPath: "/suppliers/new" }
        }
    } else if (profile?.role === "branch") {
        const { data: branchUser } = await supabase
            .from("branch_users")
            .select("branch_id, role")
            .eq("user_id", user.id)
            .single()

        if (branchUser) {
            if (branchUser.role !== "owner") {
                return { redirectPath: "/attendances" }
            }
            return { redirectPath: `/branches/${branchUser.branch_id}` }
        } else {
            return { redirectPath: "/branches/new" }
        }
    } else if (profile?.role === "organization") {
        const { data: organizationUser } = await supabase
            .from("organization_users")
            .select("organization_id")
            .eq("user_id", user.id)
            .single()

        if (organizationUser) {
            return { redirectPath: `/organizations/${organizationUser.organization_id}` }
        } else {
            return { redirectPath: "/organizations/new" }
        }
    } else if (profile?.role === "school") {
        const { data: schoolUser } = await supabase
            .from("school_users")
            .select("school_id")
            .eq("user_id", user.id)
            .single()

        if (schoolUser) {
            return { redirectPath: `/schools/${schoolUser.school_id}` }
        } else {
            return { redirectPath: "/schools/new" }
        }
    }

    // Fetch counts and stats
    const [
        { count: branchCount },
        { count: supplierCount },
        { count: pendingOrderCount },
        { count: openRequestCount },
        { data: recentOrders },
    ] = await Promise.all([
        supabase.from("branches").select("*", { count: "exact", head: true }),
        supabase.from("suppliers").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabase
            .from("orders")
            .select("*", { count: "exact", head: true })
            .in("status", ["pending", "accepted", "dispatched"]),
        supabase.from("purchase_orders").select("*", { count: "exact", head: true }).eq("status", "open"),
        supabase
            .from("orders")
            .select(`
      *,
      supplier:suppliers(name),
      branch:branches(name)
    `)
            .order("created_at", { ascending: false })
            .limit(5),
    ])

    return {
        profile: profile || undefined,
        stats: {
            branchCount: branchCount || 0,
            supplierCount: supplierCount || 0,
            pendingOrderCount: pendingOrderCount || 0,
            openRequestCount: openRequestCount || 0,
        },
        recentOrders: recentOrders || [],
    }
}
