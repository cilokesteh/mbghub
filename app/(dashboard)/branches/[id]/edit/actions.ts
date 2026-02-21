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
    latitude: z.string().optional(),
    longitude: z.string().optional(),
    timezone: z.string().default("Asia/Jakarta"),
    is_active: z.boolean().default(true),
    organization_id: z.string().optional(),
})

export async function getBranchInitialData(id: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: "Unauthorized" }
    }

    // Get user profile/role
    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single()

    const userRole = profile?.role
    let userOrgId = null

    if (userRole === "organization") {
        const { data: orgUser } = await supabase
            .from("organization_users")
            .select("organization_id")
            .eq("user_id", user.id)
            .single()
        userOrgId = orgUser?.organization_id
    }

    // Get Branch Data
    const { data: branch, error: branchError } = await supabase
        .from("v_branches")
        .select("*")
        .eq("id", id)
        .single()

    if (branchError || !branch) {
        return { error: "Branch not found" }
    }

    // Access Check
    if (userRole === "organization") {
        if (branch.organization_id !== userOrgId) {
            return { error: "Unauthorized access to this branch" }
        }
    }

    // Initial Dropdown Data
    const { data: provinces } = await supabase.from("provinces").select("id, name").order("name")
    const { data: organizations } = await supabase.from("organizations").select("id, name").eq("is_active", true).order("name")

    // Cascade Loads for Initial State
    let cities: { id: string, name: string }[] = []
    let districts: { id: string, name: string }[] = []
    let subdistricts: { id: string, name: string }[] = []

    if (branch.province_id) {
        const { data } = await supabase.from("cities").select("id, name").eq("province_id", branch.province_id).order("name")
        if (data) cities = data
    }
    if (branch.city_id) {
        const { data } = await supabase.from("districts").select("id, name").eq("city_id", branch.city_id).order("name")
        if (data) districts = data
    }
    if (branch.district_id) {
        const { data } = await supabase.from("subdistricts").select("id, name").eq("district_id", branch.district_id).order("name")
        if (data) subdistricts = data
    }

    return {
        branch,
        userRole,
        provinces: provinces || [],
        organizations: organizations || [],
        cities,
        districts,
        subdistricts,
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

export async function deleteBranch(id: string) {
    const supabase = await createClient()
    const { error } = await supabase.from("branches").delete().eq("id", id)

    if (error) {
        return { error: error.message }
    }

    revalidatePath("/branches")
    redirect("/branches")
}

export async function updateBranch(id: string, prevState: any, formData: FormData) {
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
        return { error: "Organization users cannot edit branches" }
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

    const validationResult = branchSchema.safeParse(rawData)
    if (!validationResult.success) {
        return { error: validationResult.error.errors[0].message }
    }

    const data = validationResult.data

    // 4. Secure Organization Logic
    // Fetch existing branch first to know its current state
    const { data: existingBranch, error: fetchError } = await supabase
        .from("branches")
        .select("organization_id")
        .eq("id", id)
        .single()

    if (fetchError || !existingBranch) {
        return { error: "Branch not found" }
    }

    let finalOrganizationId = data.organization_id

    if (userRole === "organization") {
        // Security check: Ensure user belongs to the same organization as the branch
        const { data: userOrg } = await supabase
            .from("organization_users")
            .select("organization_id")
            .eq("user_id", user.id)
            .single()

        // If user is org role, they CANNOT change organization_id.
        // We must use the existing one (or verify they own it).
        if (!userOrg || existingBranch.organization_id !== userOrg.organization_id) {
            // If the branch doesn't belong to their org, they shouldn't be editing it at all (middleware/page check should catch this too)
            return { error: "You do not have permission to edit this branch" }
        }

        // Enforce keeping the existing ID, ignoring client input
        finalOrganizationId = existingBranch.organization_id
    } else {
        // For Admin/others, if they didn't provide one, keep existing or let it be null (if allowed)
        // If they provided one, use it.
        if (!finalOrganizationId) {
            finalOrganizationId = existingBranch.organization_id
        }
    }

    // 5. Update Branch
    try {
        const { error: updateError } = await supabase
            .from("branches")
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
                phone: data.phone,
                email: data.email,
                coords: data.longitude && data.latitude
                    ? `SRID=4326;POINT(${data.longitude} ${data.latitude})`
                    : undefined,
                timezone: data.timezone,
                is_active: data.is_active,
                organization_id: finalOrganizationId || null, // null if allowed
                updated_at: new Date().toISOString(),
            })
            .eq("id", id)

        if (updateError) {
            console.error("Update Branch Error:", updateError)
            return { error: updateError.message }
        }

    } catch (err) {
        return { error: "Internal Server Error" }
    }

    revalidatePath("/branches")
    revalidatePath(`/branches/${id}`)
    redirect(`/branches/${id}`)
}
