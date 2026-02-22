"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function addProduct(supplierId: string, prevState: any, formData: FormData) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin" && profile?.role !== "supplier") return { error: "Permission denied" }

    const productId = formData.get("productId") as string
    const price = formData.get("price")
    const minOrderQty = formData.get("minOrderQty")
    const maxDailyCapacity = formData.get("maxDailyCapacity")
    const leadTime = formData.get("leadTime")
    const isAvailable = formData.get("isAvailable") === "true"
    const notes = formData.get("notes") as string

    if (!productId) {
        return { error: "Silakan pilih produk" }
    }

    try {
        const { error: insertError } = await supabase.from("supplier_products").insert({
            supplier_id: supplierId,
            product_id: productId,
            price: Number.parseFloat(price as string),
            min_order_qty: Number.parseFloat(minOrderQty as string) || 0,
            max_daily_capacity: maxDailyCapacity ? Number.parseFloat(maxDailyCapacity as string) : null,
            lead_time_hours: Number.parseInt(leadTime as string),
            available: isAvailable,
            notes: notes,
        })

        if (insertError) throw insertError

        revalidatePath(`/suppliers/${supplierId}/products`)
        return { success: true }
    } catch (err: any) {
        return { error: err.message || "Gagal menambahkan produk" }
    }
}

export async function deleteProduct(id: string, supplierId: string) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin" && profile?.role !== "supplier") return { error: "Permission denied" }

    try {
        const { error } = await supabase.from("supplier_products").delete().eq("id", id)

        if (error) throw error

        revalidatePath(`/suppliers/${supplierId}/products`)
        return { success: true }
    } catch (error: any) {
        return { error: error.message || "Gagal menghapus produk" }
    }
}

export async function getSupplierProductsPageData(supplierId: string, page: number = 1, limit: number = 10) {
    const supabase = await createClient()

    try {
        // Fetch supplier details
        const { data: supplier, error: supplierError } = await supabase
            .from("suppliers")
            .select("*")
            .eq("id", supplierId)
            .single()

        if (supplierError) throw supplierError
        if (!supplier) throw new Error("Supplier not found")

        // Fetch supplier products
        const from = (page - 1) * limit
        const to = from + limit - 1

        const { data: supplierProducts, count: productsCount, error: spError } = await supabase
            .from("supplier_products")
            .select(`
                *,
                product:products(*)
            `, { count: "exact" })
            .eq("supplier_id", supplierId)
            .order("created_at", { ascending: false })
            .range(from, to)

        if (spError) throw spError

        // Fetch all active products
        const { data: allProducts, error: pError } = await supabase
            .from("products")
            .select("id, name, sku, unit")
            .eq("is_active", true)
            .order("name")

        if (pError) throw pError

        // Filter available products
        const existingProductIds = new Set(supplierProducts?.map((sp) => sp.product_id))
        const availableProducts = allProducts?.filter((p) => !existingProductIds.has(p.id)) || []

        const { data: { user } } = await supabase.auth.getUser()
        let userRole = null
        if (user) {
            const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
            if (profile) userRole = profile.role
        }

        return {
            supplier,
            supplierProducts: supplierProducts || [],
            productsCount: productsCount || 0,
            availableProducts,
            userRole,
        }
    } catch (error: any) {
        console.error("Error fetching supplier products page data:", error)
        return { error: error.message || "Failed to fetch data" }
    }
}

export async function getSupplierProductsStats(supplierId: string) {
    const supabase = await createClient()

    try {
        const { data: supplierProducts, error } = await supabase
            .from("supplier_products")
            .select(`
                price,
                lead_time_hours,
                product:products(category)
            `)
            .eq("supplier_id", supplierId)

        if (error) throw error

        const totalProducts = supplierProducts?.length || 0

        const categories = new Set(
            supplierProducts
                ?.map(sp => sp.product as any)
                .map(p => p?.category)
                .filter(Boolean)
        )
        const totalCategories = categories.size

        const prices = supplierProducts?.map(sp => sp.price) || []
        const avgPrice = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0

        const leadTimes = supplierProducts?.map(sp => sp.lead_time_hours) || []
        const avgLeadTime = leadTimes.length > 0 ? leadTimes.reduce((a, b) => a + b, 0) / leadTimes.length : 0

        return {
            totalProducts,
            totalCategories,
            avgPrice,
            avgLeadTime
        }
    } catch (error: any) {
        console.error("Error fetching supplier products stats:", error)
        return { totalProducts: 0, totalCategories: 0, avgPrice: 0, avgLeadTime: 0 }
    }
}
