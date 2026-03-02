"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { StudentHealthCheck } from "@/lib/types/database"

export async function createStudentHealthCheck(studentId: string, formData: Partial<StudentHealthCheck>) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Tidak diizinkan" }

    try {
        const { error } = await supabase.from("student_health_checks").insert({
            ...formData,
            student_id: studentId,
            created_by: user.id
        })

        if (error) throw error

        revalidatePath(`/students/${studentId}`)
        return { success: true }
    } catch (err: any) {
        console.error("Kesalahan Membuat Pemeriksaan Kesehatan:", err)
        return { error: err.message || "Gagal membuat pemeriksaan kesehatan." }
    }
}

export async function deleteStudentHealthCheck(id: string, studentId: string) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Tidak diizinkan" }

    try {
        const { error } = await supabase.from("student_health_checks").delete().eq("id", id)
        if (error) throw error

        revalidatePath(`/students/${studentId}`)
        return { success: true }
    } catch (err: any) {
        console.error("Kesalahan Menghapus Pemeriksaan Kesehatan:", err)
        return { error: err.message || "Gagal menghapus pemeriksaan kesehatan" }
    }
}
