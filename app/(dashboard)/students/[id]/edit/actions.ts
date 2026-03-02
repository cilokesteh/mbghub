"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { Student } from "@/lib/types/database"

export async function updateStudent(id: string, formData: Partial<Student>) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Tidak diizinkan" }

    try {
        const { error } = await supabase.from("students").update(formData).eq("id", id)

        if (error) throw error

        revalidatePath(`/students/${id}`)
        revalidatePath("/students")
        return { success: true }
    } catch (err: any) {
        console.error("Kesalahan Memperbarui Siswa:", err)
        return { error: err.message || "Gagal memperbarui siswa." }
    }
}
