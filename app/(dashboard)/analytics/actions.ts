"use server"

import { createClient } from "@/lib/supabase/server"

export type SupplierPerformanceMetric = {
    supplier_id: string
    supplier_name: string
    total_orders: number
    on_time_deliveries: number
    late_deliveries: number
    spoilage_incidents: number
    rating: number
}

export type BranchAnalyticsMetric = {
    branch_id: string
    branch_name: string
    total_requests: number
    total_orders: number
    total_amount: number
}

export type OrderTrendMetric = {
    date: string
    orders: number
    amount: number
}

export type StatusDistributionMetric = {
    name: string
    value: number
}

export type AnalyticsData = {
    totalOrders: number
    totalAmount: number
    onTimeRate: number
    spoilageRate: number
    avgLeadTime: number
    orderTrends: OrderTrendMetric[]
    statusDistribution: StatusDistributionMetric[]
    supplierPerformance: SupplierPerformanceMetric[]
    branchAnalytics: BranchAnalyticsMetric[]
}

const statusLabels: Record<string, string> = {
    pending: "Tertunda",
    accepted: "Diterima",
    dispatched: "Dikirim",
    delivered: "Terkirim",
    cancelled: "Dibatalkan",
    rejected: "Ditolak",
}

export async function getAnalyticsData(period: string = "30"): Promise<AnalyticsData> {
    const supabase = await createClient()
    const daysAgo = new Date()
    daysAgo.setDate(daysAgo.getDate() - Number.parseInt(period))
    const dateStr = daysAgo.toISOString()
    const dateOnlyStr = dateStr.split("T")[0]

    // Fetch orders
    const { data: orders } = await supabase
        .from("orders")
        .select("id, status, total_amount, created_at, delivered_at, purchase_requests(needed_by)")
        .gte("created_at", dateStr)

    // Fetch supplier performance
    const { data: performance } = await supabase
        .from("supplier_performances")
        .select(`
        supplier_id,
        on_time_deliveries,
        late_deliveries,
        spoilage_incidents,
        total_orders,
        suppliers (name, rating)
      `)
        .gte("date", dateOnlyStr)

    // Fetch branch data
    const { data: branches } = await supabase.from("branches").select("id, name")

    const { data: requests } = await supabase
        .from("purchase_requests")
        .select("id, branch_id, total_amount")
        .gte("requested_at", dateStr)

    // Calculate KPIs
    const ordersData = orders || []
    const totalOrders = ordersData.length
    const totalAmount = ordersData.reduce((sum, o) => sum + (o.total_amount || 0), 0)

    // Calculate on-time rate
    const deliveredOrders = ordersData.filter((o) => o.status === "delivered" && o.delivered_at)
    let onTime = 0
    deliveredOrders.forEach((o) => {
        const prData = o.purchase_requests as unknown
        const pr = (Array.isArray(prData) ? prData[0] : prData) as { needed_by: string | null } | null
        if (pr?.needed_by && new Date(o.delivered_at!) <= new Date(pr.needed_by)) {
            onTime++
        }
    })
    const onTimeRate = deliveredOrders.length > 0 ? (onTime / deliveredOrders.length) * 100 : 100

    // Aggregate supplier performance
    const perfData = performance || []
    const supplierMap = new Map<string, SupplierPerformanceMetric>()
    perfData.forEach((p) => {
        // Safe casting/checking for relations
        const supplierInfo = Array.isArray(p.suppliers) ? p.suppliers[0] : p.suppliers
        const supplierName = supplierInfo?.name || "Unknown"
        const supplierRating = supplierInfo?.rating || 0

        const existing = supplierMap.get(p.supplier_id) || {
            supplier_id: p.supplier_id,
            supplier_name: supplierName,
            total_orders: 0,
            on_time_deliveries: 0,
            late_deliveries: 0,
            spoilage_incidents: 0,
            rating: supplierRating,
        }
        existing.total_orders += p.total_orders || 0
        existing.on_time_deliveries += p.on_time_deliveries || 0
        existing.late_deliveries += p.late_deliveries || 0
        existing.spoilage_incidents += p.spoilage_incidents || 0
        supplierMap.set(p.supplier_id, existing)
    })
    const suppliers = Array.from(supplierMap.values())
    const supplierPerformance = suppliers.sort((a, b) => b.total_orders - a.total_orders).slice(0, 10)

    // Calculate spoilage rate
    const totalSpoilage = suppliers.reduce((sum, s) => sum + s.spoilage_incidents, 0)
    const totalSupplierOrders = suppliers.reduce((sum, s) => sum + s.total_orders, 0)
    const spoilageRate = totalSupplierOrders > 0 ? (totalSpoilage / totalSupplierOrders) * 100 : 0

    // Calculate average lead time (mock calculation)
    const avgLeadTime = 24

    // Order trends by date
    const trendMap = new Map<string, { orders: number; amount: number }>()
    ordersData.forEach((o) => {
        const date = o.created_at.split("T")[0]
        const existing = trendMap.get(date) || { orders: 0, amount: 0 }
        existing.orders += 1
        existing.amount += o.total_amount || 0
        trendMap.set(date, existing)
    })
    const orderTrends = Array.from(trendMap.entries())
        .map(([date, data]) => ({ date, ...data }))
        .sort((a, b) => a.date.localeCompare(b.date))

    // Status distribution
    const statusMap = new Map<string, number>()
    ordersData.forEach((o) => {
        statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1)
    })
    const statusDistribution = Array.from(statusMap.entries()).map(([name, value]) => ({
        name: statusLabels[name] || name,
        value,
    }))

    // Branch analytics
    const branchMap = new Map<string, BranchAnalyticsMetric>()
        ; (branches || []).forEach((b) => {
            branchMap.set(b.id, {
                branch_id: b.id,
                branch_name: b.name,
                total_requests: 0,
                total_orders: 0,
                total_amount: 0,
            })
        })
        ; (requests || []).forEach((r) => {
            const existing = branchMap.get(r.branch_id)
            if (existing) {
                existing.total_requests += 1
                existing.total_amount += r.total_amount || 0
            }
        })
    const branchAnalytics = Array.from(branchMap.values()).sort((a, b) => b.total_requests - a.total_requests)

    return {
        totalOrders,
        totalAmount,
        onTimeRate,
        spoilageRate,
        avgLeadTime,
        orderTrends,
        statusDistribution,
        supplierPerformance,
        branchAnalytics,
    }
}
