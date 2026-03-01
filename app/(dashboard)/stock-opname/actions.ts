"use server"

import { createClient } from "@/lib/supabase/server"

export type InventoryItem = {
    id: string
    branch_id: string
    product_id: string
    qty: number
    last_updated: string
    products: {
        id: string
        name: string
        sku: string | null
        category: string | null
        unit: string | null
    } | null
}

export type StockOpnameSession = {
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
}

export async function getInventoryStats(branchId?: string) {
    const supabase = await createClient()

    let query = supabase.from("inventories").select("qty", { count: "exact" })
    if (branchId) query = query.eq("branch_id", branchId)

    const { data: inventoryData, error, count } = await query

    if (error) {
        console.error("Error fetching inventory stats:", error)
        return { totalItems: 0, lowStockAlerts: 0, outOfStock: 0 }
    }

    // Assuming low stock is < 10 for now. Realistically this should be a configurable threshold per product.
    // Assuming out of stock is <= 0.
    const totalItems = count || 0
    let lowStockAlerts = 0
    let outOfStock = 0

    inventoryData?.forEach(item => {
        if (item.qty <= 0) outOfStock++
        else if (item.qty < 10) lowStockAlerts++
    })

    return { totalItems, lowStockAlerts, outOfStock }
}

export async function getInventory(branchId?: string, page = 1, limit = 10, search = "") {
    const supabase = await createClient()
    const from = (page - 1) * limit
    const to = from + limit - 1

    let query = supabase
        .from("inventories")
        .select(`
            id, branch_id, product_id, qty, last_updated,
            products (id, name, sku, category, unit)
        `, { count: "exact" })

    if (branchId) query = query.eq("branch_id", branchId)

    // We can't search deeply nested relations easily with standard Supabase RPC without text search setup, 
    // so we will fetch and filter if there's a search, or just fetch if no search.
    // For large datasets, a custom RPC or materialized view is better. 
    // For this prototype, we'll fetch a larger set and filter if search is active (or just rely on basic filtering).

    const { data, error, count } = await query
        .order("last_updated", { ascending: false })
        .range(from, to)

    if (error) {
        console.error("Error fetching inventory:", error)
        return { items: [], count: 0 }
    }

    // Handle single object vs array for products relation
    const formattedData = (data as any[]).map(item => ({
        ...item,
        products: Array.isArray(item.products) ? item.products[0] : item.products
    })) as InventoryItem[]


    // Basic client side filtering for search if provided (note: this breaks true pagination if search is used heavily, but works for MVP)
    let finalData = formattedData
    if (search) {
        const lowerSearch = search.toLowerCase()
        finalData = formattedData.filter(item =>
            item.products?.name?.toLowerCase().includes(lowerSearch) ||
            item.products?.sku?.toLowerCase().includes(lowerSearch)
        )
    }

    return { items: finalData, count: count || 0 }
}

export async function getStockOpnameHistory(branchId?: string, page = 1, limit = 5) {
    const supabase = await createClient()
    const from = (page - 1) * limit
    const to = from + limit - 1

    let query = supabase
        .from("stock_opname")
        .select(`
            id, branch_id, status, notes, created_at, completed_at,
            profiles!stock_opname_created_by_fkey (id, name)
        `, { count: "exact" })

    if (branchId) query = query.eq("branch_id", branchId)

    const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range(from, to)

    if (error) {
        console.error("Error fetching stock opname history:", error)
        return { history: [], count: 0 }
    }

    const formattedData = (data as any[]).map(item => ({
        ...item,
        profiles: Array.isArray(item.profiles) ? item.profiles[0] : item.profiles
    })) as StockOpnameSession[]

    return { history: formattedData, count: count || 0 }
}
