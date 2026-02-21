"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

const branchSchema = z.object({
    name: z.string().min(1, "Nama harus diisi"),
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
    phone: z.string().optional(),
    email: z.string().email("Email tidak valid").optional().or(z.literal("")),
    latitude: z.string().min(1, "Latitude harus diisi"),
    longitude: z.string().min(1, "Longitude harus diisi"),
    timezone: z.string().default("Asia/Jakarta"),
    is_active: z.boolean().default(true),
    organization_id: z.string().optional(),
})

export async function createBranch(prevState: any, formData: FormData) {
    const supabase = await createClient()

    // 1. Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
        return { error: "Unauthorized" }
    }

    // 2. Get user role
    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single()

    const userRole = profile?.role

    if (userRole === "organization") {
        return { error: "Organization users cannot create branches" }
    }

    // 3. Extract and validate form data
    const rawData: any = {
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
        phone: formData.get("phone"),
        email: formData.get("email"),
        latitude: formData.get("latitude"),
        longitude: formData.get("longitude"),
        timezone: formData.get("timezone"),
        is_active: formData.get("is_active") === "true",
        organization_id: formData.get("organization_id") || undefined,
    }

    // Validate basic fields
    const validationResult = branchSchema.safeParse(rawData)
    if (!validationResult.success) {
        return { error: validationResult.error.errors[0].message }
    }

    const data = validationResult.data

    // 4. Securely determine organization_id
    let finalOrganizationId = data.organization_id

    if (userRole === "organization") {
        // Force override from DB
        const { data: userOrg } = await supabase
            .from("organization_users")
            .select("organization_id")
            .eq("user_id", user.id)
            .single()

        if (userOrg) {
            finalOrganizationId = userOrg.organization_id
        } else {
            return { error: "Organization not found for this user" }
        }
    }

    // 5. Build insert payload
    // Convert lat/long to number for validation/PostGIS string
    const lat = Number.parseFloat(data.latitude)
    const lng = Number.parseFloat(data.longitude)

    if (isNaN(lat) || isNaN(lng)) {
        return { error: "Koordinat tidak valid" }
    }

    // Insert Branch
    try {
        const { data: newBranch, error: insertError } = await supabase.from("branches").insert({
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
            phone: data.phone,
            email: data.email,
            coords: `SRID=4326;POINT(${lng} ${lat})`,
            timezone: data.timezone,
            is_active: data.is_active,
            organization_id: finalOrganizationId || null,
        })
            .select("id")
            .single()

        if (insertError) {
            console.error("Insert Branch Error:", insertError)
            return { error: insertError.message }
        }

        // 6. Link user to branch
        const isBranchRole = userRole === "branch"
        if (isBranchRole && newBranch) {
            const { error: userError } = await supabase.from("branch_users").insert({
                branch_id: newBranch.id,
                user_id: user.id,
                role: "owner"
            })
            if (userError) {
                console.error("Error linking user to branch:", userError)
                // We don't fail the whole request here, but might want to log it
            } else {
                // Update profile is_linked to true
                await supabase.from("profiles").update({ is_linked: true }).eq("id", user.id)
            }
        }

    } catch (err) {
        return { error: "Internal Server Error" }
    }

    revalidatePath("/branches")
    redirect("/branches")
}

export async function getUserRole() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    return data?.role
}

export async function getOrganizations() {
    const supabase = await createClient()
    const { data } = await supabase.from("organizations").select("id, name").eq("is_active", true).order("name")
    return data || []
}

export async function getProvinces() {
    const supabase = await createClient()
    const { data } = await supabase.from("provinces").select("id, name").order("name")
    return data || []
}

export async function getCities(provinceId: string) {
    const supabase = await createClient()
    const { data } = await supabase.from("cities").select("id, name").eq("province_id", provinceId).order("name")
    return data || []
}

export async function getDistricts(cityId: string) {
    const supabase = await createClient()
    const { data } = await supabase.from("districts").select("id, name").eq("city_id", cityId).order("name")
    return data || []
}

export async function getSubdistricts(districtId: string) {
    const supabase = await createClient()
    const { data } = await supabase.from("subdistricts").select("id, name").eq("district_id", districtId).order("name")
    return data || []
}
