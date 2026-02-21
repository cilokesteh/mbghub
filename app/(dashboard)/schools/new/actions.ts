"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

const schoolSchema = z.object({
    name: z.string().min(1, "Nama Sekolah harus diisi"),
    branch_id: z.string().optional(),
    npsn: z.string().optional(),
    address: z.string().optional(),
    subdistrict_id: z.string().optional(),
    district_id: z.string().optional(),
    city_id: z.string().optional(),
    province_id: z.string().optional(),
    country: z.string().default("Indonesia"),
    contact_name: z.string().optional(),
    contact_phone: z.string().optional(),
    email: z.string().email("Email tidak valid").optional().or(z.literal("")),
    total_students: z.coerce.number().optional(),
    latitude: z.string().min(1, "Latitude harus diisi"),
    longitude: z.string().min(1, "Longitude harus diisi"),
    is_active: z.boolean().default(true),
    // Names for geocoding fallback/storage
    subdistrict: z.string().optional(),
    district: z.string().optional(),
    city: z.string().optional(),
    province: z.string().optional(),
})

export async function getSchoolInitialData() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: "User not authenticated" }
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    let userRole = null
    let userBranchId = null

    if (profile) {
        userRole = profile.role
        if (profile.role === "branch") {
            const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
            if (branchUser) {
                userBranchId = branchUser.branch_id
            }
        }
    }

    const { data: branches } = await supabase.from("branches").select("id, name").eq("is_active", true).order("name")
    const { data: provinces } = await supabase.from("provinces").select("id, name").order("name")

    return {
        userRole,
        userBranchId,
        branches: branches || [],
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

export async function createSchool(prevState: any, formData: FormData) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: "Unauthorized" }
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    const userRole = profile?.role

    if (userRole === "organization") {
        return { error: "Organization users cannot create schools" }
    }

    const rawData = {
        name: formData.get("name"),
        branch_id: formData.get("branch_id"),
        npsn: formData.get("npsn"),
        address: formData.get("address"),
        subdistrict_id: formData.get("subdistrict_id"),
        district_id: formData.get("district_id"),
        city_id: formData.get("city_id"),
        province_id: formData.get("province_id"),
        country: formData.get("country"),
        contact_name: formData.get("contact_name"),
        contact_phone: formData.get("contact_phone"),
        email: formData.get("email"),
        total_students: formData.get("total_students"),
        latitude: formData.get("latitude"),
        longitude: formData.get("longitude"),
        is_active: formData.get("is_active") === "true",
        subdistrict: formData.get("subdistrict"),
        district: formData.get("district"),
        city: formData.get("city"),
        province: formData.get("province"),
    }

    const validationResult = schoolSchema.safeParse(rawData)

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
        const { data: newSch, error: insertError } = await supabase.from("schools").insert({
            name: data.name,
            branch_id: data.branch_id || null,
            npsn: data.npsn || null,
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
            contact_name: data.contact_name || null,
            contact_phone: data.contact_phone || null,
            email: data.email || null,
            total_students: data.total_students || 0,
            coords: `SRID=4326;POINT(${lng} ${lat})`,
            is_active: data.is_active,
        })
            .select("id")
            .single()

        if (insertError) {
            console.error("Insert School Error:", insertError)
            return { error: insertError.message }
        }

        if (newSch && userRole === "school") {
            const { error: userError } = await supabase.from("school_users").insert({
                school_id: newSch.id,
                user_id: user.id,
                role: "owner"
            })

            if (userError) {
                console.error("Error linking user to school:", userError)
                // We don't fail the whole request here, but we log it.
            } else {
                // Update profile is_linked to true
                await supabase.from("profiles").update({ is_linked: true }).eq("id", user.id)
            }
        }

    } catch (err: any) {
        return { error: err.message || "Gagal membuat Sekolah" }
    }

    revalidatePath("/schools")
    redirect("/schools")
}
