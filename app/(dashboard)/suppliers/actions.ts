"use server"

import { createClient } from "@/lib/supabase/server"
import { Supplier } from "@/lib/types/database"

export type SupplierWithRelations = Supplier & {
    supplier_products: { count: number }[]
}

export type GetSuppliersResult = {
    suppliers: SupplierWithRelations[]
    count: number | null
    userRole: string | null
}

export async function getSuppliers(page: number = 1, pageSize: number = 10): Promise<GetSuppliersResult> {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    let userRole = null
    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile) userRole = profile.role
    }

    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    const { data: suppliers, count } = await supabase
        .from("suppliers")
        .select(
            `
      *,
      supplier_products:supplier_products(count)
    `,
            { count: "exact" },
        )
        .order("created_at", { ascending: false })
        .range(start, end)

    return {
        suppliers: (suppliers as unknown as SupplierWithRelations[]) || [],
        count: count || 0,
        userRole,
    }
}

export async function getSupplierStats() {
    const supabase = await createClient()

    const { data } = await supabase
        .from("suppliers")
        .select("is_active, rating, on_time_rate")

    const stats = {
        total: data?.length || 0,
        active: data?.filter(s => s.is_active).length || 0,
        topRated: data?.filter(s => (s.rating || 0) >= 4.5).length || 0,
        reliable: data?.filter(s => (s.on_time_rate || 0) >= 90).length || 0,
    }

    return stats
}
