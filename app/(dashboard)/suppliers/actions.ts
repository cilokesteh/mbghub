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

export async function getSuppliers(page: number = 1, pageSize: number = 9): Promise<GetSuppliersResult> {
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
