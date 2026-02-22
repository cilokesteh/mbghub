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
    branches: { name: string } | null
}

export async function getOrders(statusFilter: string = "all", page: number = 1, limit: number = 10) {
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
      branches!inner (name)
    `, { count: "exact" })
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
        query = query.eq("branches.organization_id", organizationId)
    }

    const from = (page - 1) * limit
    const to = from + limit - 1

    query = query.range(from, to)

    const { data, count, error } = await query

    if (error) {
        console.error("Error fetching orders:", error)
        return { orders: [], count: 0, userRole }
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
        count: count || 0,
        userRole
    }
}

export async function getOrderStats() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { total: 0, pending: 0, inTransit: 0, delivered: 0 }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    const userRole = profile?.role
    let supplierId = null
    let branchId = null
    let organizationId = null

    if (userRole === "supplier") {
        const { data: supplierUser } = await supabase.from("supplier_users").select("supplier_id").eq("user_id", user.id).single()
        supplierId = supplierUser?.supplier_id
    } else if (userRole === "branch") {
        const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
        branchId = branchUser?.branch_id
    } else if (userRole === "organization") {
        const { data: orgUser } = await supabase.from("organization_users").select("organization_id").eq("user_id", user.id).single()
        organizationId = orgUser?.organization_id
    }

    let query = supabase.from("orders").select("status, branch_id, supplier_id, branches!inner(organization_id)")

    if (supplierId) query = query.eq("supplier_id", supplierId)
    if (branchId) query = query.eq("branch_id", branchId)
    if (organizationId) query = query.eq("branches.organization_id", organizationId)

    const { data: ords } = await query
    const orders = ords || []

    return {
        total: orders.length,
        pending: orders.filter((o) => o.status === "pending").length,
        inTransit: orders.filter((o) => ["accepted", "dispatched"].includes(o.status)).length,
        delivered: orders.filter((o) => o.status === "delivered").length,
    }
}
