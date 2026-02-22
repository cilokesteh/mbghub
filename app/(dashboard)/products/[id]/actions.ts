"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { updateRequestTotalEstimatedAmount } from "../../requests/[id]/actions"

export async function assignSupplier(purchaseItemId: string, supplierProductId: string) {
    const supabase = await createClient()

    // 1. Authenticate
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { error: "Unauthorized" }
    }

    // 2. Fetch Supplier Product Price
    const { data: supplierProduct, error: spError } = await supabase
        .from("supplier_products")
        .select(`price`)
        .eq("id", supplierProductId)
        .single()

    if (spError || !supplierProduct) {
        return { error: "Supplier product not found" }
    }

    // 3. Fetch Purchase Item Quantity
    const { data: purchaseItem, error: piError } = await supabase
        .from("purchase_items")
        .select("qty")
        .eq("id", purchaseItemId)
        .single()

    if (piError || !purchaseItem) {
        return { error: "Purchase item not found" }
    }

    // 4. Update purchase_item with supplier and estimated price (qty * price)
    const estimatedPrice = Number(supplierProduct.price) * Number(purchaseItem.qty)
    const { error } = await supabase
        .from("purchase_items")
        .update({
            supplier_product_id: supplierProductId,
            estimated_price: estimatedPrice
        })
        .eq("id", purchaseItemId)

    if (error) {
        return { error: error.message }
    }

    // 3. Revalidate
    // We don't know the request ID here without fetching it, but we can try to revalidate the general requests page
    // or arguably we should just return success and let client handle navigation/refresh.
    // If we want to revalidate the specific request page, we'd need to fetch the request ID first.

    // Let's fetch the request ID to be precise with revalidation
    const { data: item } = await supabase
        .from("purchase_items")
        .select("purchase_request_id")
        .eq("id", purchaseItemId)
        .single()

    if (item) {
        await updateRequestTotalEstimatedAmount(item.purchase_request_id)
        revalidatePath(`/requests/${item.purchase_request_id}`)
    }

    return { success: true }
}

export async function getProductDetails(id: string, page: number = 1, limit: number = 10) {
    const supabase = await createClient()

    // Fetch user role
    const { data: { user } } = await supabase.auth.getUser()
    let userRole = null
    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile) userRole = profile.role
    }

    // Fetch product details
    const { data: product, error: productError } = await supabase.from("products").select("*").eq("id", id).single()

    if (productError || !product) {
        return { error: "Product not found" }
    }

    // Fetch stats
    const { data: statsData } = await supabase
        .from("supplier_products")
        .select("price, lead_time_hours")
        .eq("product_id", id)

    let supplierCount = 0
    let minPrice = 0
    let avgPrice = 0
    let avgLeadTime = 0

    if (statsData && statsData.length > 0) {
        supplierCount = statsData.length
        const prices = statsData.map(s => Number(s.price))
        minPrice = Math.min(...prices)
        avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length

        const leadTimes = statsData.map(s => Number(s.lead_time_hours))
        avgLeadTime = Math.round(leadTimes.reduce((a, b) => a + b, 0) / leadTimes.length)
    }

    // Fetch suppliers who provide this product
    const from = (page - 1) * limit
    const to = from + limit - 1

    const { data: supplierProducts, count: totalCount, error: supplierError } = await supabase
        .from("supplier_products")
        .select(`
            *,
            supplier:suppliers(*)
        `, { count: "exact" })
        .eq("product_id", id)
        .order("price", { ascending: true })
        .range(from, to)

    return {
        product,
        supplierProducts: supplierProducts || [],
        totalCount: totalCount || 0,
        stats: {
            supplierCount,
            minPrice,
            avgPrice,
            avgLeadTime
        },
        userRole, // Now returning userRole
        error: null
    }
}
