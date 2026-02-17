"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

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

    try {
        const { error: deleteError } = await supabase.from("profiles").delete().eq("id", id)
        if (deleteError) throw deleteError

        revalidatePath("/users")
        return { success: true }
    } catch (err: any) {
        return { error: err.message || "Gagal menghapus pengguna" }
    }
}
