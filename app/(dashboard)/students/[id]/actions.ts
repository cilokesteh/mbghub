"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function getStudentById(id: string) {
    const supabase = await createClient()
    const { data: student, error } = await supabase
        .from("students")
        .select(`
            *,
            schools!students_school_id_fkey(name),
            student_health_checks(
                *,
                profiles!student_health_checks_created_by_fkey(id, full_name, role)
            )
        `)
        .eq("id", id)
        .single()

    if (error || !student) {
        console.error("Kesalahan mengambil detail siswa:", error)
        return null
    }

    if (student.student_health_checks) {
        student.student_health_checks.sort((a: any, b: any) =>
            new Date(b.check_date).getTime() - new Date(a.check_date).getTime()
        )
    }

    return student
}

export async function deleteStudent(id: string) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Tidak diizinkan" }

    try {
        const { error } = await supabase.from("students").delete().eq("id", id)

        if (error) throw error

        revalidatePath("/students")
        return { success: true }
    } catch (err: any) {
        console.error("Kesalahan Menghapus Siswa:", err)
        return { error: err.message || "Gagal menghapus siswa" }
    }
}
