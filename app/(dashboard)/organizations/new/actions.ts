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
    latitude: z.string().refine((val) => !isNaN(parseFloat(val)), "Latitude harus berupa angka"),
    longitude: z.string().refine((val) => !isNaN(parseFloat(val)), "Longitude harus berupa angka"),
    is_active: z.boolean().default(true),
})

export async function getOrganizationInitialData() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    let userRole = null
    let userId = null

    if (user) {
        userId = user.id
        const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (data) userRole = data.role
    }

    const { data: provinces } = await supabase.from("provinces").select("id, name").order("name")

    return {
        userId,
        userRole,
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

export async function createOrganization(prevState: any, formData: FormData) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: "Unauthorized" }
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    const userRole = profile?.role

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
    const lat = parseFloat(data.latitude)
    const lng = parseFloat(data.longitude)

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        return { error: "Koordinat di luar jangkauan" }
    }

    try {
        const { data: newOrg, error: insertError } = await supabase.from("organizations").insert({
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
            coords: `SRID=4326;POINT(${lng} ${lat})`,
            is_active: data.is_active,
        })
            .select("id")
            .single()

        if (insertError) {
            console.error("Insert Error:", insertError)
            return { error: insertError.message }
        }

        if (newOrg && userRole === "organization") {
            const { error: userError } = await supabase.from("organization_users").insert({
                organization_id: newOrg.id,
                user_id: user.id,
                role: "owner"
            })

            if (userError) {
                console.error("Error linking user to organization:", userError)
                // We don't fail the whole request here, but we log it.
            } else {
                // Update profile is_linked to true
                await supabase.from("profiles").update({ is_linked: true }).eq("id", user.id)
            }
        }

    } catch (err: any) {
        return { error: err.message || "Gagal membuat Yayasan" }
    }

    revalidatePath("/organizations")
    redirect("/organizations")
}
