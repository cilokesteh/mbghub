"use server"

import { createClient } from "@/lib/supabase/server"
import { School, Profile } from "@/lib/types/database"

export type SchoolWithRelations = School & {
    branches: { name: string; id: string } | null
}

export type SchoolUserWithProfile = {
    id: string
    role: string
    profiles: Profile | null
}

export type GetSchoolDetailsResult = {
    school: SchoolWithRelations | null
    schoolUsers: SchoolUserWithProfile[]
    currentUserRole: string | null
    error?: "NOT_FOUND" | "UNAUTHORIZED"
}

export async function getSchoolDetails(id: string): Promise<GetSchoolDetailsResult> {
    const supabase = await createClient()

    // Fetch user checks
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return { school: null, schoolUsers: [], currentUserRole: null, error: "UNAUTHORIZED" }
    }

    // Fetch school details
    const { data: school } = await supabase
        .from("schools")
        .select("*, branches(name, id)")
        .eq("id", id)
        .single()

    if (!school) {
        return { school: null, schoolUsers: [], currentUserRole: null, error: "NOT_FOUND" }
    }

    // Role and Permission Checks
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    if (profile?.role === "branch") {
        const { data: branchUser } = await supabase
            .from("branch_users")
            .select("branch_id")
            .eq("user_id", user.id)
            .single()

        if (school.branch_id !== branchUser?.branch_id) {
            return { school: null, schoolUsers: [], currentUserRole: profile?.role || null, error: "UNAUTHORIZED" }
        }
    }

    // Fetch related users
    const { data: schoolUsers } = await supabase
        .from("school_users")
        .select("*, profiles(*)")
        .eq("school_id", id)

    return {
        school: (school as unknown as SchoolWithRelations),
        schoolUsers: (schoolUsers as unknown as SchoolUserWithProfile[]) || [],
        currentUserRole: profile?.role || null,
    }
}
