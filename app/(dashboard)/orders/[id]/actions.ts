"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export type OrderDetail = {
    id: string
    status: string
    total_amount: number
    created_at: string
    accepted_at: string | null
    dispatched_at: string | null
    delivered_at: string | null
    tracking_info: Record<string, unknown>
    suppliers: { id: string; name: string; contact_phone: string; address: string } | null
    purchase_requests: {
        id: string
        needed_by: string | null
        branches: { name: string; address: string } | null
    } | null
    order_items: {
        id: string
        qty: number
        unit: string | null
        unit_price: number
        total_price: number
        products: { name: string; sku: string | null } | null
    }[]
}

export type Delivery = {
    id: string
    driver_name: string | null
    vehicle_plate: string | null
    eta: string | null
    actual_arrival: string | null
    quality_passed: boolean | null
    condition_notes: string | null
}

export async function getOrderDetail(id: string, page: number = 1, limit: number = 10) {
    const supabase = await createClient()

    const from = (page - 1) * limit
    const to = from + limit - 1

    const [orderRes, itemsRes, deliveryRes, userRes] = await Promise.all([
        supabase
            .from("orders")
            .select(`
        id, status, total_amount, created_at, accepted_at, dispatched_at, delivered_at, tracking_info,
        suppliers (id, name, contact_phone, address),
        purchase_requests (id, needed_by, branches (name, address))
      `)
            .eq("id", id)
            .single(),
        supabase
            .from("order_items")
            .select(`id, qty, unit, unit_price, total_price, products (name, sku)`, { count: "exact" })
            .eq("order_id", id)
            .order("id", { ascending: true })
            .range(from, to),
        supabase.from("deliveries").select("*").eq("order_id", id).maybeSingle(),
        supabase.auth.getUser(),
    ])

    const user = userRes.data.user
    let userRole = null

    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        userRole = profile?.role
    }

    if (orderRes.error) {
        console.error("Error fetching order:", orderRes.error)
        return { order: null, delivery: null }
    }

    // Handle array wrapping for relations in order details
    const orderData = orderRes.data as any
    const order = {
        ...orderData,
        suppliers: Array.isArray(orderData.suppliers) ? orderData.suppliers[0] : orderData.suppliers,
        purchase_requests: Array.isArray(orderData.purchase_requests)
            ? {
                ...orderData.purchase_requests[0],
                branches: Array.isArray(orderData.purchase_requests[0]?.branches)
                    ? orderData.purchase_requests[0].branches[0]
                    : orderData.purchase_requests[0]?.branches,
            }
            : orderData.purchase_requests
                ? {
                    ...orderData.purchase_requests,
                    branches: Array.isArray(orderData.purchase_requests.branches)
                        ? orderData.purchase_requests.branches[0]
                        : orderData.purchase_requests.branches,
                }
                : null,
        order_items: (itemsRes.data || []).map((item: any) => ({
            ...item,
            products: Array.isArray(item.products) ? item.products[0] : item.products,
        })),
    }

    return {
        order: order as OrderDetail,
        itemsCount: itemsRes.count || 0,
        delivery: deliveryRes.data as Delivery | null,
        userRole,
    }
}

export async function updateOrderStatus(id: string, newStatus: string, purchaseRequestId?: string) {
    const supabase = await createClient()
    const updates: Record<string, unknown> = { status: newStatus }

    if (newStatus === "accepted") updates.accepted_at = new Date().toISOString()
    if (newStatus === "dispatched") updates.dispatched_at = new Date().toISOString()
    if (newStatus === "delivered") updates.delivered_at = new Date().toISOString()

    await supabase.from("orders").update(updates).eq("id", id)

    if (purchaseRequestId) {
        await supabase
            .from("purchase_requests")
            .update({ status: newStatus === "delivered" ? "delivered" : "dispatched" })
            .eq("id", purchaseRequestId)
    }

    revalidatePath(`/orders/${id}`)
    revalidatePath("/orders")
}

export async function submitDeliveryQC(
    orderId: string,
    supplierId: string,
    purchaseRequestId: string,
    qcData: {
        passed: boolean
        notes: string
        spoilage: boolean
        rating: number
    }
) {
    const supabase = await createClient()

    // Create/update delivery record
    await supabase.from("deliveries").upsert({
        order_id: orderId,
        actual_arrival: new Date().toISOString(),
        quality_passed: qcData.passed,
        condition_notes: qcData.notes,
    })

    // Create review
    await supabase.from("reviews").insert({
        order_id: orderId,
        supplier_id: supplierId,
        rating: qcData.rating,
        comment: qcData.notes,
        spoilage_report: qcData.spoilage,
    })

    // Update order status
    await supabase.from("orders").update({
        status: "delivered",
        delivered_at: new Date().toISOString()
    }).eq("id", orderId)

}

export async function processOrderReceipt(
    orderId: string,
    supplierId: string,
    branchId: string,
    purchaseRequestId: string | undefined,
    receivedItems: {
        orderItemId: string
        productId: string
        orderedQty: number
        receivedQty: number
        unitPrice: number
    }[],
    qcData: {
        passed: boolean
        notes: string
        spoilage: boolean
        rating: number
    }
) {
    const supabase = await createClient()

    // 1. Submit Delivery QC Data
    await supabase.from("deliveries").upsert({
        order_id: orderId,
        actual_arrival: new Date().toISOString(),
        quality_passed: qcData.passed,
        condition_notes: qcData.notes,
    })

    await supabase.from("reviews").insert({
        order_id: orderId,
        supplier_id: supplierId,
        rating: qcData.rating,
        comment: qcData.notes,
        spoilage_report: qcData.spoilage,
    })

    // 2. Check if there are any discrepancies
    const hasDiscrepancy = receivedItems.some(item => item.orderedQty !== item.receivedQty)
    const newStatus = hasDiscrepancy ? "partially_received" : "received"

    // 3. Update Inventory for accepted quantities
    for (const item of receivedItems) {
        if (item.receivedQty > 0) {
            // Check if inventory exists
            const { data: existingInventory } = await supabase
                .from("inventories")
                .select("id, qty")
                .eq("branch_id", branchId)
                .eq("product_id", item.productId)
                .single()

            if (existingInventory) {
                await supabase
                    .from("inventories")
                    .update({
                        qty: existingInventory.qty + item.receivedQty,
                        last_updated: new Date().toISOString()
                    })
                    .eq("id", existingInventory.id)
            } else {
                await supabase
                    .from("inventories")
                    .insert({
                        branch_id: branchId,
                        product_id: item.productId,
                        qty: item.receivedQty,
                        last_updated: new Date().toISOString()
                    })
            }
        }
    }

    // 4. Update Original Order Status
    await supabase.from("orders").update({
        status: newStatus,
        received_at: new Date().toISOString()
    }).eq("id", orderId)

    // 5. If Partially Received, Create a New Order for Missing Quantity
    if (hasDiscrepancy) {
        // Calculate new order total
        let missingTotalAmount = 0
        const missingItems = receivedItems
            .filter(item => item.orderedQty > item.receivedQty)
            .map(item => {
                const missingQty = item.orderedQty - item.receivedQty
                const totalPrice = missingQty * item.unitPrice
                missingTotalAmount += totalPrice
                return {
                    productId: item.productId,
                    qty: missingQty,
                    unitPrice: item.unitPrice,
                    totalPrice: totalPrice,
                    // Get supplier_product_id if possible by fetching original order item
                    orderItemId: item.orderItemId
                }
            })

        if (missingItems.length > 0) {
            // Fetch original order items to get supplier_product_id and unit
            const { data: originalItems } = await supabase
                .from("order_items")
                .select("id, supplier_product_id, unit")
                .in("id", missingItems.map(i => i.orderItemId))

            // Calculate expected delivery for the urgent order (tomorrow)
            const tomorrow = new Date()
            tomorrow.setDate(tomorrow.getDate() + 1)

            // Create new order
            const { data: newOrder, error: orderError } = await supabase.from("orders").insert({
                purchase_request_id: purchaseRequestId || null,
                supplier_id: supplierId,
                branch_id: branchId,
                status: "pending",
                total_amount: missingTotalAmount,
                expected_delivery: tomorrow.toISOString(),
                notes: "URGENT REORDER: Pengiriman sebelumnya tidak lengkap/rusak. Otomatis dibuat oleh sistem."
            }).select("id").single()

            if (newOrder && originalItems) {
                // Insert new order items
                const newOrderItemsData = missingItems.map(missing => {
                    const original = originalItems.find(o => o.id === missing.orderItemId)
                    return {
                        order_id: newOrder.id,
                        product_id: missing.productId,
                        supplier_product_id: original?.supplier_product_id,
                        qty: missing.qty,
                        unit: original?.unit,
                        unit_price: missing.unitPrice,
                        total_price: missing.totalPrice
                    }
                })

                await supabase.from("order_items").insert(newOrderItemsData)
            }
        }
    }

    revalidatePath(`/orders/${orderId}`)
    revalidatePath("/orders")
}
