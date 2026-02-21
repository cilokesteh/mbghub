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
    delivery_radius_km: z.coerce.number().min(0).default(50),
    notes: z.string().optional(),
    is_active: z.boolean().default(true),
    // Names for geocoding fallback/storage
    subdistrict: z.string().optional(),
    district: z.string().optional(),
    city: z.string().optional(),
    province: z.string().optional(),
    latitude: z.string().min(1, "Latitude harus diisi"),
    longitude: z.string().min(1, "Longitude harus diisi"),
})

export async function getSupplier(id: string) {
    const supabase = await createClient()

    // Parallel fetching for initial data
    const [provRes, supplierRes] = await Promise.all([
        supabase.from("provinces").select("id, name").order("name"),
        supabase.from("v_suppliers").select("*").eq("id", id).single()
    ])

    const supplierData = supplierRes.data
    let cities: any[] = []
    let districts: any[] = []
    let subdistricts: any[] = []

    if (supplierData) {
        if (supplierData.province_id) {
            const { data } = await supabase.from("cities").select("id, name").eq("province_id", supplierData.province_id).order("name")
            if (data) cities = data
        }
        if (supplierData.city_id) {
            const { data } = await supabase.from("districts").select("id, name").eq("city_id", supplierData.city_id).order("name")
            if (data) districts = data
        }
        if (supplierData.district_id) {
            const { data } = await supabase.from("subdistricts").select("id, name").eq("district_id", supplierData.district_id).order("name")
            if (data) subdistricts = data
        }
    }

    return {
        provinces: provRes.data || [],
        supplier: supplierData,
        cities,
        districts,
        subdistricts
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

export async function updateSupplier(id: string, prevState: any, formData: FormData) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin" && profile?.role !== "supplier") return { error: "Permission denied" }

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

    try {
        const { error: updateError } = await supabase
            .from("suppliers")
            .update({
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
                country: data.country,
                coords: `SRID=4326;POINT(${data.longitude} ${data.latitude})`,
                delivery_radius_meters: (data.delivery_radius_km || 50) * 1000,
                notes: data.notes || null,
                is_active: data.is_active,
                updated_at: new Date().toISOString(),
            })
            .eq("id", id)

        if (updateError) throw updateError

    } catch (err: any) {
        return { error: err.message || "Gagal memperbarui Pemasok" }
    }

    revalidatePath(`/suppliers/${id}`)
    redirect(`/suppliers/${id}`)
}

export async function deleteSupplier(id: string) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin" && profile?.role !== "supplier") return { error: "Permission denied" }

    try {
        const { error: deleteError } = await supabase.from("suppliers").delete().eq("id", id)
        if (deleteError) throw deleteError
    } catch (err: any) {
        return { error: err.message || "Gagal menghapus Pemasok" }
    }

    revalidatePath("/suppliers")
    redirect("/suppliers")
}
