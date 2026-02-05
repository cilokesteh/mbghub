"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

export async function getProfile() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return { error: "User not authenticated" }
    }

    const { data } = await supabase
        .from("profiles")
        .select("id, email, full_name, role")
        .eq("id", user.id)
        .single()

    return { profile: data }
}

export async function updateProfile(prevState: any, formData: FormData) {
    const supabase = await createClient()

    const fullName = formData.get("fullName") as string
    const id = formData.get("id") as string

    if (!id) return { error: "User ID is missing" }

    const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName })
        .eq("id", id)

    if (error) {
        return { error: "Gagal memperbarui profil" }
    }

    revalidatePath("/settings")
    return { success: "Profil berhasil diperbarui", fullName }
}

export async function changePassword(prevState: any, formData: FormData) {
    const supabase = await createClient()

    const currentPassword = formData.get("currentPassword") as string
    const newPassword = formData.get("newPassword") as string
    const confirmPassword = formData.get("confirmPassword") as string

    if (!currentPassword || !newPassword || !confirmPassword) {
        return { error: "Semua kolom harus diisi" }
    }

    if (newPassword !== confirmPassword) {
        return { error: "Konfirmasi password tidak cocok" }
    }

    if (newPassword.length < 6) {
        return { error: "Password baru minimal 6 karakter" }
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) {
        return { error: "User tidak ditemukan" }
    }

    // Verify current password by signing in
    const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
    })

    if (signInError) {
        return { error: "Password saat ini salah" }
    }

    // Update password
    const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
    })

    if (updateError) {
        return { error: "Gagal memperbarui password: " + updateError.message }
    }

    return { success: "Password berhasil diperbarui" }
}

export async function signOutAction() {
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect("/auth/login")
}
