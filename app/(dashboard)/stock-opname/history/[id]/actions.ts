"use server"

import { createClient } from "@/lib/supabase/server"

export type StockOpnameDetail = {
    id: string
    branch_id: string
    status: string
    notes: string | null
    created_at: string
    completed_at: string | null
    profiles: {
        id: string
        name: string
    } | null
    stock_opname_items: {
        id: string
        product_id: string
        system_qty: number
        physical_qty: number
        variance_qty: number
        reason: string | null
        products: {
            name: string
            sku: string | null
            unit: string | null
            category: string | null
        } | null
    }[]
}

export async function getStockOpnameDetail(id: string) {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("stock_opname")
        .select(`
            id, branch_id, status, notes, created_at, completed_at,
            profiles!stock_opname_created_by_fkey (id, name),
            stock_opname_items (
                id, product_id, system_qty, physical_qty, variance_qty, reason,
                products (name, sku, unit, category)
            )
        `)
        .eq("id", id)
        .single()

    if (error) {
        console.error("Error fetching stock opname detail:", error)
        return null
    }

    // Process array/relation shapes
    const formattedData = {
        ...data,
        profiles: Array.isArray(data.profiles) ? data.profiles[0] : data.profiles,
        stock_opname_items: (data.stock_opname_items as any[]).map(item => ({
            ...item,
            products: Array.isArray(item.products) ? item.products[0] : item.products
        }))
    }

    return formattedData as StockOpnameDetail
}
