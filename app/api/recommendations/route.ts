import { NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient()
    const { branchId, productIds, neededBy, limit = 10 } = await request.json()

    if (!branchId || !productIds || productIds.length === 0) {
      return NextResponse.json({ error: "branchId and productIds are required" }, { status: 400 })
    }

    // Calculate hours until needed (default 48 hours if not specified)
    let hoursUntilNeeded = 48
    if (neededBy) {
      const neededDate = new Date(neededBy)
      const now = new Date()
      hoursUntilNeeded = Math.max(1, (neededDate.getTime() - now.getTime()) / (1000 * 60 * 60))
    }

    // Call the recommend_suppliers function we created in the database
    const { data: recommendations, error } = await supabase.rpc("recommend_suppliers", {
      p_branch_id: branchId,
      p_product_ids: productIds,
      p_hours_until_needed: hoursUntilNeeded,
      p_limit: limit,
    })

    if (error) {
      console.error("Recommendation error:", error)

      // Fallback to simple distance-based query if function doesn't exist
      const { data: branch } = await supabase.from("branches").select("coords").eq("id", branchId).single()

      if (!branch) {
        return NextResponse.json({ error: "Branch not found" }, { status: 404 })
      }

      // Simple fallback query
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
            available
          )
        `)
        .eq("is_active", true)

      // Filter suppliers that have at least one of the requested products
      const filteredSuppliers =
        suppliers?.filter((s) =>
          s.supplier_products.some(
            (sp: { product_id: string; available: boolean }) => productIds.includes(sp.product_id) && sp.available,
          ),
        ) || []

      // Calculate simple scores
      const scored = filteredSuppliers.map((supplier) => {
        const relevantProducts = supplier.supplier_products.filter((sp: { product_id: string }) =>
          productIds.includes(sp.product_id),
        )
        const avgPrice =
          relevantProducts.reduce((sum: number, sp: { price: number }) => sum + sp.price, 0) / relevantProducts.length
        const avgLeadTime =
          relevantProducts.reduce((sum: number, sp: { lead_time_hours: number }) => sum + sp.lead_time_hours, 0) /
          relevantProducts.length

        return {
          supplier_id: supplier.id,
          supplier_name: supplier.name,
          address: supplier.address,
          city: supplier.city,
          rating: supplier.rating || 0,
          reliability_score: supplier.reliability_score || 0,
          distance_meters: null, // Can't calculate without PostGIS
          avg_price: avgPrice,
          avg_lead_time_hours: avgLeadTime,
          products_available: relevantProducts.length,
          products_requested: productIds.length,
          total_score: (supplier.rating || 0) * 0.3 + (supplier.reliability_score || 0) * 0.3,
          can_meet_deadline: avgLeadTime <= hoursUntilNeeded,
        }
      })

      return NextResponse.json({
        recommendations: scored.sort((a, b) => b.total_score - a.total_score).slice(0, limit),
        fallback: true,
      })
    }

    // Enrich recommendations with additional data
    const enrichedRecommendations = await Promise.all(
      (recommendations || []).map(
        async (rec: {
          supplier_id: string
          supplier_name: string
          distance_meters: number
          avg_price: number
          avg_lead_time_hours: number
          products_available: number
          products_requested: number
          rating: number
          reliability_score: number
          total_score: number
        }) => {
          // Get product details for this supplier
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

          // Get recent performance
          const { data: performance } = await supabase
            .from("supplier_performance")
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
          }
        },
      ),
    )

    return NextResponse.json({
      recommendations: enrichedRecommendations,
      branch_id: branchId,
      products_requested: productIds.length,
      hours_until_needed: hoursUntilNeeded,
    })
  } catch (error) {
    console.error("Recommendation API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
