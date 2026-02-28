"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

export type PurchaseRequest = {
    id: string
    branch_id: string
    needed_by: string | null
    branches: { name: string } | null
}

export type PurchaseItem = {
    product_id: string
    products: { name: string } | null
}

export type Recommendation = {
    supplier_id: string
    supplier_name: string
    address?: string
    city?: string
    distance_km: string | null
    distance_meters: number | null
    avg_price: number
    avg_lead_time_hours: number
    products_available: number
    products_requested: number
    rating: number
    reliability_score: number
    total_score: number
    can_meet_deadline: boolean
    estimated_delivery_hours: number
    performance?: {
        total_orders: number
        on_time_rate: string | null
        spoilage_rate: string | null
    } | null
    products: Array<{
        price: number
        lead_time_hours: number
        products?: { name: string; sku: string; perishability_score: number } | null
    }>
}

export async function getRecommendations(requestId: string) {
    const supabase = await createClient()

    // Fetch request details
    const { data: requestData, error: requestError } = await supabase
        .from("purchase_requests")
        .select("id, branch_id, needed_by, branches (name)")
        .eq("id", requestId)
        .single()

    if (requestError || !requestData) {
        throw new Error("Request not found")
    }

    // Fetch items
    const { data: itemsData } = await supabase
        .from("purchase_items")
        .select("product_id, products (name)")
        .eq("purchase_request_id", requestId)

    const items = (itemsData as PurchaseItem[]) || []
    const productIds = items.map((i) => i.product_id)
    const branchId = requestData.branch_id
    const neededBy = requestData.needed_by
    const limit = 10

    if (!branchId || productIds.length === 0) {
        return { request: requestData as PurchaseRequest, items, recommendations: [] }
    }

    // Calculate hours until needed
    let hoursUntilNeeded = 48
    if (neededBy) {
        const neededDate = new Date(neededBy)
        const now = new Date()
        hoursUntilNeeded = Math.max(1, (neededDate.getTime() - now.getTime()) / (1000 * 60 * 60))
    }

    let recommendations = null
    let rpcError = null

    // Try RPC
    const { data: rpcData, error: err1 } = await supabase.rpc("recommend_suppliers", {
        p_branch_id: branchId,
        p_product_ids: productIds,
        p_needed_by: neededBy || new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        p_limit: limit,
    })

    if (!err1) {
        recommendations = rpcData
    } else {
        console.error("Recommendation RPC error:", err1.message)
        rpcError = err1
    }

    if (rpcError || !recommendations) {
        // Fallback logic
        const { data: suppliers } = await supabase
            .from("suppliers")
            .select(`
        id,
        name,
        address,
        city,
        delivery_radius_meters,
        rating,
        reliability_score,
        is_active,
        supplier_products (
          product_id,
          price,
          lead_time_hours,
          available,
          products (name, sku, perishability_score)
        )
      `)
            .eq("is_active", true)

        const filteredSuppliers =
            suppliers?.filter((s) =>
                s.supplier_products.some(
                    (sp: { product_id: string; available: boolean }) => productIds.includes(sp.product_id) && sp.available,
                ),
            ) || []

        const scored = await Promise.all(
            filteredSuppliers.map(async (supplier) => {
                const relevantProducts = supplier.supplier_products.filter(
                    (sp: { product_id: string; available: boolean }) => productIds.includes(sp.product_id) && sp.available,
                )

                const avgPrice =
                    relevantProducts.length > 0
                        ? relevantProducts.reduce((sum: number, sp: { price: number }) => sum + (sp.price || 0), 0) /
                        relevantProducts.length
                        : 0

                const avgLeadTime =
                    relevantProducts.length > 0
                        ? relevantProducts.reduce(
                            (sum: number, sp: { lead_time_hours: number }) => sum + (sp.lead_time_hours || 0),
                            0,
                        ) / relevantProducts.length
                        : 24

                const { data: performance } = await supabase
                    .from("supplier_performances")
                    .select("on_time_deliveries, late_deliveries, spoilage_incidents, total_orders")
                    .eq("supplier_id", supplier.id)
                    .order("date", { ascending: false })
                    .limit(30)

                const totalOrders = performance?.reduce((sum, p) => sum + (p.total_orders || 0), 0) || 0
                const onTimeDeliveries = performance?.reduce((sum, p) => sum + (p.on_time_deliveries || 0), 0) || 0
                const spoilageIncidents = performance?.reduce((sum, p) => sum + (p.spoilage_incidents || 0), 0) || 0

                const ratingScore = (supplier.rating || 0) / 5
                const reliabilityScore = supplier.reliability_score || 0
                const onTimeRate = totalOrders > 0 ? onTimeDeliveries / totalOrders : 0.5
                const leadTimeScore = Math.max(0, 1 - avgLeadTime / 72)

                const totalScore = ratingScore * 0.25 + reliabilityScore * 0.25 + onTimeRate * 0.25 + leadTimeScore * 0.25

                return {
                    supplier_id: supplier.id,
                    supplier_name: supplier.name,
                    address: supplier.address,
                    city: supplier.city,
                    rating: supplier.rating || 0,
                    reliability_score: supplier.reliability_score || 0,
                    distance_meters: null,
                    distance_km: null,
                    avg_price: avgPrice,
                    avg_lead_time_hours: avgLeadTime,
                    products_available: relevantProducts.length,
                    products_requested: productIds.length,
                    total_score: totalScore,
                    can_meet_deadline: avgLeadTime <= hoursUntilNeeded,
                    estimated_delivery_hours: avgLeadTime,
                    products: relevantProducts,
                    performance: {
                        total_orders: totalOrders,
                        on_time_rate: totalOrders > 0 ? ((onTimeDeliveries / totalOrders) * 100).toFixed(1) : null,
                        spoilage_rate: totalOrders > 0 ? ((spoilageIncidents / totalOrders) * 100).toFixed(1) : null,
                    },
                }
            }),
        )
        recommendations = scored.sort((a, b) => b.total_score - a.total_score).slice(0, limit)
    }

    // Enrich recommendations
    const enrichedRecommendations = await Promise.all(
        (recommendations || []).map(async (rec: any) => {
            const { data: products } = await supabase
                .from("supplier_products")
                .select(`
          price,
          lead_time_hours,
          available,
          products (name, sku, perishability_score)
        `)
                .eq("supplier_id", rec.supplier_id)
                .in("product_id", productIds)

            const { data: performance } = await supabase
                .from("supplier_performances")
                .select("on_time_deliveries, late_deliveries, spoilage_incidents, total_orders")
                .eq("supplier_id", rec.supplier_id)
                .order("date", { ascending: false })
                .limit(30)

            const totalOrders = performance?.reduce((sum, p) => sum + (p.total_orders || 0), 0) || 0
            const onTimeDeliveries = performance?.reduce((sum, p) => sum + (p.on_time_deliveries || 0), 0) || 0
            const spoilageIncidents = performance?.reduce((sum, p) => sum + (p.spoilage_incidents || 0), 0) || 0

            return {
                ...rec,
                distance_km: rec.distance_meters ? (rec.distance_meters / 1000).toFixed(1) : null,
                products: products || [],
                performance: {
                    total_orders: totalOrders,
                    on_time_rate: totalOrders > 0 ? ((onTimeDeliveries / totalOrders) * 100).toFixed(1) : null,
                    spoilage_rate: totalOrders > 0 ? ((spoilageIncidents / totalOrders) * 100).toFixed(1) : null,
                },
                can_meet_deadline: rec.avg_lead_time_hours <= hoursUntilNeeded,
                estimated_delivery_hours: rec.avg_lead_time_hours,
            } as Recommendation
        })
    )

    return { request: requestData as PurchaseRequest, items, recommendations: enrichedRecommendations }
}

export async function createOrderFromRecommendation(requestId: string, supplier: Recommendation) {
    const supabase = await createClient()

    // Calculate total amount
    const totalAmount = supplier.products.reduce((sum, p) => sum + (p.price || 0), 0)

    // Create order
    const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
            purchase_request_id: requestId,
            supplier_id: supplier.supplier_id,
            status: "pending",
            total_amount: totalAmount,
        })
        .select("id")
        .single()

    if (orderError || !order) {
        throw new Error("Failed to create order")
    }

    // Update purchase request status
    await supabase.from("purchase_requests").update({ status: "ordered" }).eq("id", requestId)

    // Create notification for supplier
    const { data: supplierUsers } = await supabase
        .from("supplier_users")
        .select("user_id")
        .eq("supplier_id", supplier.supplier_id)

    if (supplierUsers && supplierUsers.length > 0) {
        await supabase.from("notifications").insert(
            supplierUsers.map((su) => ({
                user_id: su.user_id,
                type: "new_order",
                title: "New Order Received",
                message: `You have a new order #${order.id.slice(0, 8)} waiting for confirmation.`,
                data: { order_id: order.id },
            })),
        )
    }

    revalidatePath(`/requests/${requestId}`)
    revalidatePath("/orders")
    return order.id
}
