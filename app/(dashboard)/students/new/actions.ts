"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { Student } from "@/lib/types/database"

export async function createStudent(formData: Partial<Student>) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    let finalSchoolId = formData.school_id
    if (!finalSchoolId) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (profile?.role === 'school') {
            const { data: su } = await supabase.from('school_users').select('school_id').eq('user_id', user.id).single()
            if (su) finalSchoolId = su.school_id
        }
    }

    if (!finalSchoolId) return { error: "School ID is required for a student." }

    try {
        const { error } = await supabase.from("students").insert({
            ...formData,
            school_id: finalSchoolId
        })

        if (error) throw error

        revalidatePath("/students")
        return { success: true }
    } catch (err: any) {
        console.error("Create Student Error:", err)
        return { error: err.message || "Failed to create student. NISN might already exist." }
    }
}
