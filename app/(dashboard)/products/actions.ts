"use server"

import { createClient } from "@/lib/supabase/server"
import { Product } from "@/lib/types/database"

export type ProductWithRelations = Product & {
    supplier_products: { count: number }[]
}

export type GetProductsResult = {
    products: ProductWithRelations[]
    count: number | null
    userRole: string | null
}

export async function getProducts(page: number = 1, pageSize: number = 10): Promise<GetProductsResult> {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    let userRole: string | null = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile) {
            userRole = profile.role
        }
    }

    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    const { data: products, count } = await supabase
        .from("products")
        .select(
            `
      *,
      supplier_products:supplier_products(count)
    `,
            { count: "exact" },
        )
        .eq("is_active", true)
        .order("name")
        .range(start, end)

    // Cast the result to match the expected type, as Supabase types might be inferred differently for relations
    return {
        products: (products as unknown as ProductWithRelations[]) || [],
        count: count || 0,
        userRole,
    }
}

export async function getProductStats() {
    const supabase = await createClient()

    const { data: products } = await supabase
        .from("products")
        .select("id, category, perishability_score")
        .eq("is_active", true)

    const total = products?.length || 0

    const categories = new Set(products?.map(p => p.category).filter(Boolean))
    const totalCategories = categories.size

    const highRisk = products?.filter(p => (p.perishability_score || 0) >= 8).length || 0
    const lowRisk = products?.filter(p => (p.perishability_score || 0) <= 4).length || 0

    return { total, totalCategories, highRisk, lowRisk }
}
