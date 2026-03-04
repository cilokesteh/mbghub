"use server"

import { createClient } from "@/lib/supabase/server"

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
