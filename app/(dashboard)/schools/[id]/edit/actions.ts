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
    is_active: z.boolean().default(true),
    // Names for geocoding fallback/storage
    subdistrict: z.string().optional(),
    district: z.string().optional(),
    city: z.string().optional(),
    province: z.string().optional(),
    latitude: z.string().min(1, "Latitude harus diisi"),
    longitude: z.string().min(1, "Longitude harus diisi"),
})

export async function getSchool(id: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: "User not authenticated" }
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    let userRole = null
    let hasAccess = true

    if (profile) {
        userRole = profile.role

        if (profile.role === "branch") {
            const { data: branchUser } = await supabase.from("branch_users").select("branch_id").eq("user_id", user.id).single()
            const { data: checkSchool } = await supabase.from("schools").select("branch_id").eq("id", id).single()

            if (checkSchool && checkSchool.branch_id !== branchUser?.branch_id) {
                hasAccess = false
            }
        }
    }

    if (!hasAccess) {
        return { error: "Unauthorized access", redirect: "/schools" }
    }

    // Parallel fetching for initial data
    const [provRes, schoolRes] = await Promise.all([
        supabase.from("provinces").select("id, name").order("name"),
        supabase.from("v_schools").select("*").eq("id", id).single()
    ])

    const schoolData = schoolRes.data
    let cities: any[] = []
    let districts: any[] = []
    let subdistricts: any[] = []

    if (schoolData) {
        if (schoolData.province_id) {
            const { data } = await supabase.from("cities").select("id, name").eq("province_id", schoolData.province_id).order("name")
            if (data) cities = data
        }
        if (schoolData.city_id) {
            const { data } = await supabase.from("districts").select("id, name").eq("city_id", schoolData.city_id).order("name")
            if (data) districts = data
        }
        if (schoolData.district_id) {
            const { data } = await supabase.from("subdistricts").select("id, name").eq("district_id", schoolData.district_id).order("name")
            if (data) subdistricts = data
        }
    }

    // Fetch branches separately as it's not part of the main school data dependency
    const { data: branchesData } = await supabase.from("branches").select("id, name").eq("is_active", true).order("name")

    return {
        userRole,
        hasAccess,
        branches: branchesData || [],
        provinces: provRes.data || [],
        school: schoolData,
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

export async function updateSchool(id: string, prevState: any, formData: FormData) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { error: "User not authenticated" }
    }
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role === "organization") {
        return { error: "Organization users cannot edit schools" }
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
        is_active: formData.get("is_active") === "true",
        subdistrict: formData.get("subdistrict"),
        district: formData.get("district"),
        city: formData.get("city"),
        province: formData.get("province"),
        latitude: formData.get("latitude"),
        longitude: formData.get("longitude"),
    }

    const validationResult = schoolSchema.safeParse(rawData)

    if (!validationResult.success) {
        return { error: validationResult.error.errors[0].message }
    }

    const data = validationResult.data

    try {
        const { error: updateError } = await supabase
            .from("schools")
            .update({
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
                country: data.country,
                coords: `SRID=4326;POINT(${data.longitude} ${data.latitude})`, // Added coords
                contact_name: data.contact_name || null,
                contact_phone: data.contact_phone || null,
                email: data.email || null,
                total_students: data.total_students || 0,
                is_active: data.is_active,
                updated_at: new Date().toISOString(),
            })
            .eq("id", id)

        if (updateError) throw updateError

    } catch (err: any) {
        return { error: err.message || "Gagal memperbarui Sekolah" }
    }

    revalidatePath(`/schools/${id}`)
    redirect(`/schools/${id}`)
}

export async function deleteSchool(id: string) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile?.role === "organization") {
            return { error: "Organization users cannot delete schools" }
        }
    }

    try {
        const { error: deleteError } = await supabase.from("schools").delete().eq("id", id)
        if (deleteError) throw deleteError
    } catch (err: any) {
        return { error: err.message || "Gagal menghapus Sekolah" }
    }

    revalidatePath("/schools")
    redirect("/schools")
}
