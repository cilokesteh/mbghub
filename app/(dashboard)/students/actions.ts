"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function getStudents(schoolId?: string, page = 1, limit = 10, search = "") {
    const supabase = await createClient()
    const from = (page - 1) * limit
    const to = from + limit - 1

    let query = supabase
        .from("students")
        .select(`
            *,
            schools!students_school_id_fkey(name)
        `, { count: "exact" })

    // Auto filter by school if user has 'school' role
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (profile?.role === 'school') {
            const { data: su } = await supabase.from('school_users').select('school_id').eq('user_id', user.id).single()
            if (su) query = query.eq('school_id', su.school_id)
        } else if (schoolId) {
            query = query.eq('school_id', schoolId)
        }
    }

    if (search) {
        query = query.or(`name.ilike.%${search}%,nisn.ilike.%${search}%`)
    }

    const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range(from, to)

    if (error) {
        console.error("Error fetching students:", error)
        return { items: [], count: 0 }
    }

    return { items: data, count: count || 0 }
}
