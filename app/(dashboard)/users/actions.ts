"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

export async function getUsers() {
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
    const { data: users, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })

    if (error) {
        return { error: error.message }
    }

    return { users, currentUserRole: profile.role }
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


export async function createUser(formData: any) {
    const supabase = await createClient()

    // Authorization check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const { data: adminProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (adminProfile?.role !== "admin") return { error: "Permission denied" }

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
