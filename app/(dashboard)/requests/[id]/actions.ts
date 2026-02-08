"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export type PurchaseRequestDetail = {
    id: string
    request_number: string
    status: string
    requested_at: string
    needed_by: string | null
    notes: string | null
    total_estimated_amount: number | null
    branches: { id: string; name: string; address: string } | null
    users: { full_name: string; email: string } | null
}

export type PurchaseItemDetail = {
    id: string
    qty: number
    unit: string
    products: { id: string; name: string; sku: string; perishability_score: number } | null
    preferred_supplier_id: string | null
}

export type OrderDetail = {
    id: string
    status: string
    total_amount: number
    created_at: string
    accepted_at: string | null
    dispatched_at: string | null
    delivered_at: string | null
    suppliers: { name: string } | null
}

export async function getRequestDetails(requestId: string) {
    const supabase = await createClient()

    const [requestRes, itemsRes, ordersRes] = await Promise.all([
        supabase
            .from("purchase_requests")
            .select(`
        id, request_number, status, requested_at, needed_by, notes, total_estimated_amount,
        branches!inner (id, name, address),
        users:created_by (full_name, email)
      `)
            .eq("id", requestId)
            .single(),
        supabase
            .from("purchase_items")
            .select(`
        id, qty, unit, preferred_supplier_id,
        products (id, name, sku, perishability_score)
      `)
            .eq("purchase_request_id", requestId),
        supabase
            .from("orders")
            .select(`
        id, status, total_amount, created_at, accepted_at, dispatched_at, delivered_at,
        suppliers (name)
      `)
            .eq("purchase_request_id", requestId)
            .order("created_at", { ascending: false }),
    ])

    // Transform data to handle array-wrapped relations
    const rData = requestRes.data as any
    if (rData) {
        if (Array.isArray(rData.branches)) rData.branches = rData.branches[0]
        if (Array.isArray(rData.users)) rData.users = rData.users[0]
    }

    const iData = (itemsRes.data || []) as any[]
    const formattedItems = iData.map((item) => ({
        ...item,
        products: Array.isArray(item.products) ? item.products[0] : item.products,
    }))

    const oData = (ordersRes.data || []) as any[]
    const formattedOrders = oData.map((order) => ({
        ...order,
        suppliers: Array.isArray(order.suppliers) ? order.suppliers[0] : order.suppliers,
    }))

    // ... existing code ...
    const { data: { user } } = await supabase.auth.getUser()
    let userRole = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile) {
            userRole = profile.role
        }
    }

    return {
        request: rData as PurchaseRequestDetail | null,
        items: formattedItems as PurchaseItemDetail[],
        orders: formattedOrders as OrderDetail[],
        userRole, // Return userRole
        error: requestRes.error ? requestRes.error.message : null
    }
}

export async function updateRequestStatus(requestId: string, newStatus: string) {
    const supabase = await createClient()

    // Permission Check for Rejection
    if (newStatus === "rejected") {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return { error: "Unauthorized" }

        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        const userRole = profile?.role

        if (userRole !== "organization" && userRole !== "admin") {
            return { error: "Only organization or admin can reject requests" }
        }
    }

    const { error } = await supabase
        .from("purchase_requests")
        .update({ status: newStatus })
        .eq("id", requestId)

    if (error) {
        return { error: error.message }
    }

    revalidatePath(`/requests/${requestId}`)
    return { success: true }
}
