"use server"

import { createClient } from "@/lib/supabase/server"

export type Order = {
    id: string
    order_number: string
    status: string
    total_amount: number
    created_at: string
    accepted_at: string | null
    dispatched_at: string | null
    delivered_at: string | null
    suppliers: { name: string } | null
    purchase_requests: { branches: { name: string } | null } | null
}

export async function getOrders(statusFilter: string = "all") {
    const supabase = await createClient()

    let query = supabase
        .from("orders")
        .select(`
      id,
      order_number,
      status,
      total_amount,
      created_at,
      accepted_at,
      dispatched_at,
      delivered_at,
      suppliers (name),
      purchase_requests (branches (name))
    `)
        .order("created_at", { ascending: false })

    if (statusFilter !== "all") {
        query = query.eq("status", statusFilter)
    }

    const { data, error } = await query

    if (error) {
        console.error("Error fetching orders:", error)
        return []
    }

    // Handle array wrapping for relations if needed
    const orders = (data || []).map((order: any) => ({
        ...order,
        suppliers: Array.isArray(order.suppliers) ? order.suppliers[0] : order.suppliers,
        purchase_requests: Array.isArray(order.purchase_requests)
            ? {
                ...order.purchase_requests[0],
                branches: Array.isArray(order.purchase_requests[0]?.branches)
                    ? order.purchase_requests[0].branches[0]
                    : order.purchase_requests[0]?.branches
            }
            : order.purchase_requests
                ? {
                    ...order.purchase_requests,
                    branches: Array.isArray(order.purchase_requests.branches)
                        ? order.purchase_requests.branches[0]
                        : order.purchase_requests.branches
                }
                : null
    }))

    const { data: { user } } = await supabase.auth.getUser()
    let userRole = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        userRole = profile?.role
    }

    return {
        orders: orders as Order[],
        userRole
    }
}
