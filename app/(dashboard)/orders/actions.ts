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

    const { data: { user } } = await supabase.auth.getUser()
    let userRole = null
    let supplierId = null
    let branchId = null
    let organizationId = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        userRole = profile?.role

        if (userRole === "supplier") {
            const { data: supplierUser } = await supabase
                .from("supplier_users")
                .select("supplier_id")
                .eq("user_id", user.id)
                .single()
            supplierId = supplierUser?.supplier_id
        } else if (userRole === "branch") {
            const { data: branchUser } = await supabase
                .from("branch_users")
                .select("branch_id")
                .eq("user_id", user.id)
                .single()
            branchId = branchUser?.branch_id
        } else if (userRole === "organization") {
            const { data: orgUser } = await supabase
                .from("organization_users")
                .select("organization_id")
                .eq("user_id", user.id)
                .single()
            organizationId = orgUser?.organization_id
        }
    }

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
      purchase_requests!inner (
        branches!inner (
          name,
          organization_id
        )
      )
    `)
        .order("created_at", { ascending: false })

    if (statusFilter !== "all") {
        query = query.eq("status", statusFilter)
    }

    if (supplierId) {
        query = query.eq("supplier_id", supplierId)
    }

    if (branchId) {
        query = query.eq("branch_id", branchId)
    }

    if (organizationId) {
        query = query.eq("purchase_requests.branches.organization_id", organizationId)
    }

    const { data, error } = await query

    if (error) {
        console.error("Error fetching orders:", error)
        return { orders: [], userRole }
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

    return {
        orders: orders as Order[],
        userRole
    }
}
