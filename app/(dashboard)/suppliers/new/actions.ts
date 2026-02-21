"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

const supplierSchema = z.object({
    name: z.string().min(1, "Nama Perusahaan harus diisi"),
    contact_name: z.string().optional(),
    contact_phone: z.string().optional(),
    email: z.string().email("Email tidak valid").optional().or(z.literal("")),
    address: z.string().optional(),
    subdistrict_id: z.string().optional(),
    district_id: z.string().optional(),
    city_id: z.string().optional(),
    province_id: z.string().optional(),
    country: z.string().default("Indonesia"),
    latitude: z.string().min(1, "Latitude harus diisi"),
    longitude: z.string().min(1, "Longitude harus diisi"),
    delivery_radius_km: z.coerce.number().min(0).default(50),
    notes: z.string().optional(),
    is_active: z.boolean().default(true),
    // Names for geocoding fallback/storage
    subdistrict: z.string().optional(),
    district: z.string().optional(),
    city: z.string().optional(),
    province: z.string().optional(),
})

export async function getSupplierInitialData() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    let userRole = null
    let userId = null

    if (user) {
        userId = user.id
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile) userRole = profile.role
    }

    const { data: provinces } = await supabase.from("provinces").select("id, name").order("name")

    return {
        userRole,
        userId,
        provinces: provinces || []
    }
}

export async function getLocations(type: 'city' | 'district' | 'subdistrict', parentId: string) {
    const supabase = await createClient()
    let query;

    if (type === 'city') {
        query = supabase.from("cities").select("id, name").eq("province_id", parentId).order("name")
    } else if (type === 'district') {
        query = supabase.from("districts").select("id, name").eq("city_id", parentId).order("name")
    } else if (type === 'subdistrict') {
        query = supabase.from("subdistricts").select("id, name").eq("district_id", parentId).order("name")
    } else {
        return []
    }

    const { data } = await query
    return data || []
}

export async function createSupplier(prevState: any, formData: FormData) {
    const supabase = await createClient()

    // Get User ID for linking
    const { data: { user } } = await supabase.auth.getUser()
    let userId = user?.id

    // We can also double check role here if needed, but the client also checks.
    // Ideally, we should fetch role again to be secure, or pass it via hidden input if we trust it (we shouldn't trust it for security).
    // Safest is to refetch or assume if they are creating they might be a supplier.
    // Actually, we should fetch the role to decide if we link them.

    let userRole = null;
    if (userId) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).single()
        userRole = profile?.role
    }

    const rawData = {
        name: formData.get("name"),
        contact_name: formData.get("contact_name"),
        contact_phone: formData.get("contact_phone"),
        email: formData.get("email"),
        address: formData.get("address"),
        subdistrict_id: formData.get("subdistrict_id"),
        district_id: formData.get("district_id"),
        city_id: formData.get("city_id"),
        province_id: formData.get("province_id"),
        country: formData.get("country"),
        latitude: formData.get("latitude"),
        longitude: formData.get("longitude"),
        delivery_radius_km: formData.get("delivery_radius_km"),
        notes: formData.get("notes"),
        is_active: formData.get("is_active") === "true",
        subdistrict: formData.get("subdistrict"),
        district: formData.get("district"),
        city: formData.get("city"),
        province: formData.get("province"),
    }

    const validationResult = supplierSchema.safeParse(rawData)

    if (!validationResult.success) {
        return { error: validationResult.error.errors[0].message }
    }

    const data = validationResult.data

    // Validate coordinates
    const lat = Number.parseFloat(data.latitude)
    const lng = Number.parseFloat(data.longitude)

    if (isNaN(lat) || isNaN(lng)) {
        return { error: "Harap masukkan koordinat yang valid" }
    }

    try {
        const { data: newSupplier, error: insertError } = await supabase.from("suppliers").insert({
            name: data.name,
            contact_name: data.contact_name || null,
            contact_phone: data.contact_phone || null,
            email: data.email || null,
            address: data.address || null,
            subdistrict_id: data.subdistrict_id || null,
            district_id: data.district_id || null,
            city_id: data.city_id || null,
            province_id: data.province_id || null,
            subdistrict: data.subdistrict || "",
            district: data.district || "",
            city: data.city || "",
            province: data.province || "",
            country: data.country || "Indonesia",
            coords: `SRID=4326;POINT(${lng} ${lat})`,
            delivery_radius_meters: (data.delivery_radius_km || 50) * 1000,
            notes: data.notes || null,
            is_active: data.is_active,
        })
            .select("id")
            .single()

        if (insertError) {
            console.error("Insert Supplier Error:", insertError)
            throw insertError
        }

        if (userRole === "supplier" && newSupplier && userId) {
            const { error: userError } = await supabase.from("supplier_users").insert({
                supplier_id: newSupplier.id,
                user_id: userId,
                role: "owner"
            })

            if (userError) {
                console.error("Error linking user to supplier:", userError)
                // We log but don't fail the whole request, although strictly we should ensure consistency.
            } else {
                // Update profile is_linked to true
                await supabase.from("profiles").update({ is_linked: true }).eq("id", userId)
            }
        }

    } catch (err: any) {
        return { error: err.message || "Gagal membuat pemasok" }
    }

    revalidatePath("/suppliers")
    redirect("/suppliers")
}
