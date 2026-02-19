"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

const organizationSchema = z.object({
    name: z.string().min(1, "Nama Yayasan harus diisi"),
    address: z.string().optional(),
    subdistrict_id: z.string().optional(),
    district_id: z.string().optional(),
    city_id: z.string().optional(),
    province_id: z.string().optional(),
    subdistrict: z.string().optional(),
    district: z.string().optional(),
    city: z.string().optional(),
    province: z.string().optional(),
    country: z.string().default("Indonesia"),
    contact_name: z.string().optional(),
    contact_phone: z.string().optional(),
    email: z.string().email("Email tidak valid").optional().or(z.literal("")),
    latitude: z.string().optional(),
    longitude: z.string().optional(),
    is_active: z.boolean().default(true),
})

export async function getOrganizationInitialData(id: string) {
    const supabase = await createClient()

    // Load Organization
    const { data: org, error: orgError } = await supabase
        .from("v_organizations")
        .select("*")
        .eq("id", id)
        .single()

    if (orgError || !org) {
        return { error: orgError.message }
        //return { error: "Organization not found" }
    }

    // Load Provinces
    const { data: provinces } = await supabase.from("provinces").select("id, name").order("name")

    // Cascade Loads
    let cities: { id: string, name: string }[] = []
    let districts: { id: string, name: string }[] = []
    let subdistricts: { id: string, name: string }[] = []

    if (org.province_id) {
        const { data } = await supabase.from("cities").select("id, name").eq("province_id", org.province_id).order("name")
        if (data) cities = data
    }
    if (org.city_id) {
        const { data } = await supabase.from("districts").select("id, name").eq("city_id", org.city_id).order("name")
        if (data) districts = data
    }
    if (org.district_id) {
        const { data } = await supabase.from("subdistricts").select("id, name").eq("district_id", org.district_id).order("name")
        if (data) subdistricts = data
    }

    return {
        org,
        provinces: provinces || [],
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

export async function deleteOrganization(id: string) {
    const supabase = await createClient()
    const { error } = await supabase.from("organizations").delete().eq("id", id)

    if (error) {
        return { error: error.message }
    }

    revalidatePath("/organizations")
    redirect("/organizations")
}

export async function updateOrganization(id: string, prevState: any, formData: FormData) {
    const supabase = await createClient()

    const rawData = {
        name: formData.get("name"),
        address: formData.get("address"),
        subdistrict_id: formData.get("subdistrict_id") || undefined,
        district_id: formData.get("district_id") || undefined,
        city_id: formData.get("city_id") || undefined,
        province_id: formData.get("province_id") || undefined,
        subdistrict: formData.get("subdistrict") || undefined,
        district: formData.get("district") || undefined,
        city: formData.get("city") || undefined,
        province: formData.get("province") || undefined,
        country: formData.get("country"),
        contact_name: formData.get("contact_name"),
        contact_phone: formData.get("contact_phone"),
        email: formData.get("email"),
        latitude: formData.get("latitude"),
        longitude: formData.get("longitude"),
        is_active: formData.get("is_active") === "true",
    }

    const validationResult = organizationSchema.safeParse(rawData)
    if (!validationResult.success) {
        return { error: validationResult.error.errors[0].message }
    }

    const data = validationResult.data

    try {
        const { error: updateError } = await supabase
            .from("organizations")
            .update({
                name: data.name,
                address: data.address,
                subdistrict_id: data.subdistrict_id || null,
                district_id: data.district_id || null,
                city_id: data.city_id || null,
                province_id: data.province_id || null,
                subdistrict: data.subdistrict,
                district: data.district,
                city: data.city,
                province: data.province,
                country: data.country,
                contact_name: data.contact_name,
                contact_phone: data.contact_phone,
                email: data.email,
                coords: data.longitude && data.latitude
                    ? `SRID=4326;POINT(${data.longitude} ${data.latitude})`
                    : undefined,
                is_active: data.is_active,
                updated_at: new Date().toISOString(),
            })
            .eq("id", id)

        if (updateError) {
            console.error("Update Error:", updateError)
            return { error: updateError.message }
        }

    } catch (err: any) {
        return { error: err.message || "Gagal memperbarui Yayasan" }
    }

    revalidatePath("/organizations")
    revalidatePath(`/organizations/${id}`)
    redirect(`/organizations/${id}`)
}
