"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

export async function getUsers(page: number = 1, limit: number = 10) {
    const supabase = await createClient()

    // Authenticate user
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect("/auth/login")
    }

    // Check if user is admin
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    if (profile?.role !== "admin") {
        // In a server action called from client, we might want to return an error or redirect
        // checking the caller's context, but redirect works if it's main data fetch
        // For security, just return unauthorized if not main page load, but here we treat it as data fetch
        // If this is used in useEffect, redirect might be handled by client or we return error
        return { error: "Unauthorized", redirect: "/dashboard" }
    }

    // Fetch all users
    let query = supabase
        .from("profiles")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })

    const from = (page - 1) * limit
    const to = from + limit - 1

    query = query.range(from, to)

    const { data: users, count, error } = await query

    if (error) {
        return { error: error.message }
    }

    return { users, count: count || 0, currentUserRole: profile.role }
}

export async function updateUser(id: string, formData: any) {
    const supabase = await createClient()

    // Authorization check (Double check admin)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: adminProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (adminProfile?.role !== "admin") return { error: "Permission denied" }

    // Check if target user is linked
    const { data: targetUser } = await supabase.from("profiles").select("is_linked").eq("id", id).single()
    if (targetUser?.is_linked) {
        return { error: "Pengguna yang terhubung dengan entitas tidak dapat diedit." }
    }

    try {
        const { error: updateError } = await supabase
            .from("profiles")
            .update({
                full_name: formData.full_name || null,
                phone: formData.phone || null,
                role: formData.role,
                is_active: formData.is_active,
                updated_at: new Date().toISOString(),
            })
            .eq("id", id)

        if (updateError) throw updateError

        revalidatePath("/users")
        return { success: true }
    } catch (err: any) {
        return { error: err.message || "Gagal memperbarui pengguna" }
    }
}

export async function deleteUser(id: string) {
    const supabase = await createClient()

    // Authorization check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: adminProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (adminProfile?.role !== "admin") return { error: "Permission denied" }

    // Use Admin API to delete user from Auth
    const supabaseAdmin = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        }
    )

    try {
        const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(id)
        if (deleteError) return { error: deleteError.message }

        revalidatePath("/users")
        return { success: true }
    } catch (err: any) {
        return { error: err.message || "Gagal menghapus pengguna" }
    }
}


export async function setUserPlan(id: string, plan: "trial" | "active" | "expired" | "suspended", extendDays?: number) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: adminProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (adminProfile?.role !== "admin") return { error: "Permission denied" }

    let trial_ends_at: string | null = null
    if (plan === "trial") {
        const base = extendDays && extendDays > 0 ? Date.now() : Date.now()
        trial_ends_at = new Date(base + (extendDays ?? 14) * 86_400_000).toISOString()
    }

    const { error } = await supabase.from("profiles").update({ plan, trial_ends_at }).eq("id", id)
    if (error) return { error: error.message }

    revalidatePath("/users")
    return { success: true }
}

export async function createUser(formData: any) {
    const supabase = await createClient()

    // Authorization check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: adminProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    // Allow if user is admin, OR if user is branch AND they are creating a branch role
    const isAuthorized = adminProfile?.role === "admin" || (adminProfile?.role === "branch" && formData.role === "branch")

    if (!isAuthorized) return { error: "Permission denied" }

    const email = formData.email
    const password = formData.password
    const fullName = formData.full_name
    const phone = formData.phone
    const role = formData.role

    // 1. Check if user already exists in profiles
    const { data: existingProfile } = await supabase.from("profiles").select("id").eq("email", email).single()
    if (existingProfile) {
        return { error: "Pengguna dengan email tersebut sudah ada." }
    }

    if (password.length < 6) {
        return { error: "Kata sandi harus minimal 6 karakter" }
    }


    // Use Admin API to create user with email_confirm: true
    const supabaseAdmin = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        }
    )

    const { data: authUser, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
            full_name: fullName,
            role: role,
            phone: phone,
        }
    })

    if (error) {
        return { error: error.message }
    }

    revalidatePath("/users")
    return { success: true }
}

export async function getLinkableEntities(role: string) {
    const supabase = await createClient()

    type OwnerRow = Record<string, string>

    // Authorization check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized", data: null }

    const { data: adminProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (adminProfile?.role !== "admin") return { error: "Permission denied", data: null }

    // Map role to table names
    const roleMap: Record<string, { entityTable: string, linkTable: string, entityIdField: string }> = {
        organization: { entityTable: "organizations", linkTable: "organization_users", entityIdField: "organization_id" },
        branch: { entityTable: "branches", linkTable: "branch_users", entityIdField: "branch_id" },
        supplier: { entityTable: "suppliers", linkTable: "supplier_users", entityIdField: "supplier_id" },
        school: { entityTable: "schools", linkTable: "school_users", entityIdField: "school_id" },
    }

    const mapping = roleMap[role]
    if (!mapping) {
        return { error: "Invalid role for linking", data: null }
    }

    // 1. Get all entities of this type that already have an owner
    const { data: owners } = await supabase
        .from(mapping.linkTable)
        .select(mapping.entityIdField)
        .eq("role", "owner")
        .returns<OwnerRow[]>()

    const ownerEntityIds = owners ? owners.map(o => o[mapping.entityIdField]) : []

    // 2. Query entities, excluding those that already have an owner
    let query = supabase
        .from(mapping.entityTable)
        .select("id, name")
        .order("name")

    if (ownerEntityIds.length > 0) {
        query = query.not("id", "in", `(${ownerEntityIds.join(',')})`)
    }

    const { data, error } = await query

    if (error) {
        console.error(`Failed to fetch ${mapping.entityTable}:`, error)
        return { error: `Gagal mengambil data ${formatRole(role)}`, data: null }
    }

    return { data, error: null }
}

function formatRole(role: string) {
    const roleNames: Record<string, string> = {
        organization: "Yayasan",
        branch: "SPPG",
        supplier: "Pemasok",
        school: "Sekolah",
    }
    return roleNames[role] || role
}

export async function linkUserToEntity(userId: string, entityId: string, role: string) {
    const supabase = await createClient()

    // Authorization check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: adminProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (adminProfile?.role !== "admin") return { error: "Permission denied" }

    const roleTableMap: Record<string, { table: string, idField: string }> = {
        organization: { table: "organization_users", idField: "organization_id" },
        branch: { table: "branch_users", idField: "branch_id" },
        supplier: { table: "supplier_users", idField: "supplier_id" },
        school: { table: "school_users", idField: "school_id" },
    }

    const mapping = roleTableMap[role]
    if (!mapping) {
        return { error: "Invalid role for linking" }
    }

    // Insert into relation table
    const { error: insertError } = await supabase
        .from(mapping.table)
        .insert({
            user_id: userId,
            [mapping.idField]: entityId,
            role: "owner", // By default owner for all new linked users from admin menu
            is_active: true
        })

    if (insertError) {
        console.error("Failed to link user:", insertError)
        return { error: "Gagal menghubungkan pengguna ke entitas" }
    }

    // Update profile is_linked
    const { error: updateError } = await supabase
        .from("profiles")
        .update({ is_linked: true, updated_at: new Date().toISOString() })
        .eq("id", userId)

    if (updateError) {
        console.error("Failed to update user profile:", updateError)
        // Note: rollback logic could be here if critical, but simplified for now
        return { error: "Gagal memperbarui status pengguna" }
    }

    revalidatePath("/users")
    return { success: true, error: null }
}

export async function getUserStats() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { total: 0, active: 0, admins: 0, needsLinking: 0 }

    const { data: users, error } = await supabase
        .from("profiles")
        .select("role, is_active, is_linked")

    if (error) {
        return { total: 0, active: 0, admins: 0, needsLinking: 0 }
    }

    const allUsers = users || []

    return {
        total: allUsers.length,
        active: allUsers.filter((u) => u.is_active).length,
        admins: allUsers.filter((u) => u.role === "admin").length,
        needsLinking: allUsers.filter((u) => !u.is_linked && ["organization", "branch", "supplier", "school"].includes(u.role)).length,
    }
}
