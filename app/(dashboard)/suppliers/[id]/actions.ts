"use server"

import { createClient } from "@/lib/supabase/server"
import { Supplier, Product, Order, Review, Branch } from "@/lib/types/database"

export type SupplierProductWithProduct = {
    id: string
    supplier_id: string
    product_id: string
    product: Product | null
    price: number
    lead_time_hours: number
    available: boolean
}

export type OrderWithBranch = Order & {
    branch: { name: string } | null
}

export type ReviewWithBranch = Review & {
    branch: { name: string } | null
}

export type GetSupplierDetailsResult = {
    supplier: Supplier | null
    supplierProducts: SupplierProductWithProduct[]
    recentOrders: OrderWithBranch[]
    reviews: ReviewWithBranch[]
    reviewCount: number
    orderCount: number
    currentUserRole: string | null
    error?: "NOT_FOUND" | "UNAUTHORIZED"
}

export async function getSupplierDetails(id: string): Promise<GetSupplierDetailsResult> {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return {
            supplier: null,
            supplierProducts: [],
            recentOrders: [],
            reviews: [],
            reviewCount: 0,
            orderCount: 0,
            currentUserRole: null,
            error: "UNAUTHORIZED"
        }
    }

    const { data: supplier } = await supabase.from("suppliers").select("*").eq("id", id).single()

    if (!supplier) {
        return {
            supplier: null,
            supplierProducts: [],
            recentOrders: [],
            reviews: [],
            reviewCount: 0,
            orderCount: 0,
            currentUserRole: null,
            error: "NOT_FOUND"
        }
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    // Fetch supplier products with product details
    const { data: supplierProducts } = await supabase
        .from("supplier_products")
        .select(`
      *,
      product:products(*)
    `)
        .eq("supplier_id", id)
        .order("created_at", { ascending: false })

    // Fetch recent orders
    const { data: recentOrders, count: orderCount } = await supabase
        .from("orders")
        .select(
            `
      *,
      branch:branches(name)
    `,
            { count: "exact" },
        )
        .eq("supplier_id", id)
        .order("created_at", { ascending: false })
        .limit(5)

    // Fetch reviews
    const { data: reviews, count: reviewCount } = await supabase
        .from("reviews")
        .select(
            `
      *,
      branch:branches(name)
    `,
            { count: "exact" },
        )
        .eq("supplier_id", id)
        .order("created_at", { ascending: false })
        .limit(5)

    return {
        supplier,
        supplierProducts: (supplierProducts as unknown as SupplierProductWithProduct[]) || [],
        recentOrders: (recentOrders as unknown as OrderWithBranch[]) || [],
        reviews: (reviews as unknown as ReviewWithBranch[]) || [],
        reviewCount: reviewCount || 0,
        orderCount: orderCount || 0,
        currentUserRole: profile?.role || null,
    }
}
