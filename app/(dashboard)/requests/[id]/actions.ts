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
    supplier_product_id: string | null
    suppliers: { id: string; name: string } | null
    estimated_price: number | null
}

export type OrderDetail = {
    id: string
    order_number: string
    status: string
    total_amount: number
    created_at: string
    accepted_at: string | null
    dispatched_at: string | null
    delivered_at: string | null
    suppliers: { name: string } | null
}

export async function getRequestDetails(requestId: string, page: number = 1, limit: number = 10) {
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
        id, qty, unit, supplier_product_id, estimated_price,
        products (id, name, sku, perishability_score),
        supplier_products (
            id,
            price,
            suppliers (
                id, 
                name
            )
        )
      `, { count: "exact" })
            .eq("purchase_request_id", requestId)
            .order("id", { ascending: false })
            .range((page - 1) * limit, page * limit - 1),
        supabase
            .from("orders")
            .select(`
        id, order_number, status, total_amount, created_at, accepted_at, dispatched_at, delivered_at,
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
    const formattedItems = iData.map((item) => {
        const product = Array.isArray(item.products) ? item.products[0] : item.products
        const supplierProduct = Array.isArray(item.supplier_products) ? item.supplier_products[0] : item.supplier_products
        const supplier = supplierProduct ? (Array.isArray(supplierProduct.suppliers) ? supplierProduct.suppliers[0] : supplierProduct.suppliers) : null

        return {
            ...item,
            products: product,
            suppliers: supplier,
        }
    })

    const oData = (ordersRes.data || []) as any[]
    const formattedOrders = oData.map((order) => ({
        ...order,
        suppliers: Array.isArray(order.suppliers) ? order.suppliers[0] : order.suppliers,
    }))

    // Fetch matched items count across all pages
    const { count: matchedCount } = await supabase
        .from("purchase_items")
        .select("*", { count: "exact", head: true })
        .eq("purchase_request_id", requestId)
        .not("supplier_product_id", "is", null)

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
        itemsCount: itemsRes.count || 0,
        matchedItemsCount: matchedCount || 0,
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

export async function submitOrder(requestId: string) {
    const supabase = await createClient()

    // 1. Auth & Role Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "organization") {
        return { error: "Only organization users can submit orders" }
    }

    // 2. Fetch Request & Items
    const { data: request } = await supabase.from("purchase_requests").select("status, branch_id").eq("id", requestId).single()
    if (!request) return { error: "Request not found" }

    if (!["open", "matched"].includes(request.status)) {
        return { error: "Request must be open or matched to submit order" }
    }

    const { data: items } = await supabase
        .from("purchase_items")
        .select(`
            id, 
            product_id, 
            supplier_product_id, 
            qty, 
            unit, 
            products(
                name
            ),
            supplier_products (
                supplier_id,
                price
            )
        `)
        .eq("purchase_request_id", requestId)

    if (!items || items.length === 0) return { error: "No items in request" }

    // 3. Group by Supplier
    const itemsToOrder = items.filter(i => i.supplier_product_id)
    if (itemsToOrder.length === 0) return { error: "No items have a supplier assigned" }

    const itemsBySupplier: Record<string, typeof items> = {}
    itemsToOrder.forEach(item => {
        // Handle potentially array-wrapped relation
        const sp: any = item.supplier_products
        const supplierData = Array.isArray(sp) ? sp[0] : sp
        const supplierId = supplierData?.supplier_id

        if (!supplierId) {
            console.error("Missing supplier data for item:", item.id)
            return
        }

        if (!itemsBySupplier[supplierId]) itemsBySupplier[supplierId] = []
        itemsBySupplier[supplierId].push(item)
    })

    // 4. Create Orders Transactionally (simulated in Supabase via separate calls, or RCP/Pg function if available. standard calls for now)

    for (const [supplierId, supplierItems] of Object.entries(itemsBySupplier)) {
        // Calculate total
        const totalAmount = supplierItems.reduce((sum, item) => {
            const sp: any = item.supplier_products
            const price = Number(Array.isArray(sp) ? sp[0]?.price : sp?.price) || 0
            return sum + price * Number(item.qty)
        }, 0)

        // Create Order
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .insert({
                purchase_request_id: requestId,
                supplier_id: supplierId,
                branch_id: request.branch_id,
                status: "pending",
                total_amount: totalAmount
            })
            .select("id")
            .single()

        if (orderError || !order) {
            console.error("Failed to create order:", orderError)
            return { error: "Failed to create order" }
            // In a real app we'd want a proper transaction to rollback
        }

        // Create Order Items
        const orderItemsData = supplierItems.map(item => {
            const sp: any = item.supplier_products
            const price = Number(Array.isArray(sp) ? sp[0]?.price : sp?.price) || 0

            return {
                order_id: order.id,
                product_id: item.product_id,
                supplier_product_id: item.supplier_product_id,
                qty: item.qty,
                unit: item.unit,
                unit_price: price,
                total_price: price * item.qty
            }
        })

        const { error: itemsError } = await supabase.from("order_items").insert(orderItemsData)
        if (itemsError) {
            console.error("Failed to create order items:", itemsError)
            return { error: "Failed to create order items" }
        }
    }

    // 5. Update Request Status
    const allMatched = items.length === itemsToOrder.length
    const newStatus = allMatched ? "ordered" : "partially_ordered"

    await supabase
        .from("purchase_requests")
        .update({ status: newStatus })
        .eq("id", requestId)

    revalidatePath(`/requests/${requestId}`)
    return { success: true }
}

export async function removeSupplier(purchaseItemId: string) {
    const supabase = await createClient()

    // 1. Auth & Role Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "organization") {
        return { error: "Only organization users can modify requests" }
    }

    // 2. Get Request ID for revalidation
    const { data: item } = await supabase.from("purchase_items").select("purchase_request_id").eq("id", purchaseItemId).single()
    if (!item) return { error: "Item not found" }

    // 3. Update Item
    const { error } = await supabase
        .from("purchase_items")
        .update({
            supplier_product_id: null,
            estimated_price: null
        })
        .eq("id", purchaseItemId)

    if (error) {
        return { error: error.message }
    }

    // 4. Update Request Total Estimated Amount
    await updateRequestTotalEstimatedAmount(item.purchase_request_id)

    revalidatePath(`/requests/${item.purchase_request_id}`)
    return { success: true }
}

export async function updateRequestTotalEstimatedAmount(requestId: string) {
    const supabase = await createClient()

    // 1. Get all items for the request
    const { data: items, error: itemsError } = await supabase
        .from("purchase_items")
        .select("estimated_price")
        .eq("purchase_request_id", requestId)

    if (itemsError) {
        console.error("Error fetching items for total calculation:", itemsError)
        return
    }

    // 2. Calculate total
    const total = items.reduce((sum, item) => sum + (item.estimated_price || 0), 0)

    // 3. Update request
    const { error: updateError } = await supabase
        .from("purchase_requests")
        .update({ total_estimated_amount: total })
        .eq("id", requestId)

    if (updateError) {
        console.error("Error updating request total estimated amount:", updateError)
    }
}
