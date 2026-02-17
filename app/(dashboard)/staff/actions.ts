"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const addStaffSchema = z.object({
    email: z.string().email("Email tidak valid"),
    role: z.enum(["manager", "staff", "owner"]),
})

export async function getStaff() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) return { error: "Unauthorized" }

    // Get current user's profile to check role
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    if (!profile) return { error: "Profile not found" }

    let staffList = []
    let entityId = null
    let userRoleInEntity = null

    try {
        if (profile.role === "branch") {
            const { data: branchUser } = await supabase
                .from("branch_users")
                .select("branch_id, role")
                .eq("user_id", user.id)
                .single()

            if (branchUser) {
                entityId = branchUser.branch_id
                userRoleInEntity = branchUser.role
                const { data } = await supabase
                    .from("branch_users")
                    .select("id, role, is_active, created_at, user:profiles(id, full_name, email, phone, role)")
                    .eq("branch_id", entityId)
                staffList = data || []
            }
        } else if (profile.role === "organization") {
            const { data: orgUser } = await supabase
                .from("organization_users")
                .select("organization_id, role")
                .eq("user_id", user.id)
                .single()

            if (orgUser) {
                entityId = orgUser.organization_id
                userRoleInEntity = orgUser.role
                const { data } = await supabase
                    .from("organization_users")
                    .select("id, role, is_active, created_at, user:profiles(id, full_name, email, phone, role)")
                    .eq("organization_id", entityId)
                staffList = data || []
            }
        } else if (profile.role === "school") {
            const { data: schoolUser } = await supabase
                .from("school_users")
                .select("school_id, role")
                .eq("user_id", user.id)
                .single()

            if (schoolUser) {
                entityId = schoolUser.school_id
                userRoleInEntity = schoolUser.role
                const { data } = await supabase
                    .from("school_users")
                    .select("id, role, is_active, created_at, user:profiles(id, full_name, email, phone, role)")
                    .eq("school_id", entityId)
                staffList = data || []
            }
        } else if (profile.role === "supplier") {
            const { data: supplierUser } = await supabase
                .from("supplier_users")
                .select("supplier_id, role")
                .eq("user_id", user.id)
                .single()

            if (supplierUser) {
                entityId = supplierUser.supplier_id
                userRoleInEntity = supplierUser.role
                const { data } = await supabase
                    .from("supplier_users")
                    .select("id, role, is_active, created_at, user:profiles(id, full_name, email, phone, role)")
                    .eq("supplier_id", entityId)
                staffList = data || []
            }
        }
    } catch (error) {
        console.error("Error fetching staff:", error)
        return { error: "Gagal mengambil data staff" }
    }

    return { staff: staffList, currentUserRole: userRoleInEntity, currentUserId: user.id }
}

export async function addStaff(prevState: any, formData: FormData) {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) return { error: "Unauthorized" }

    const email = formData.get("email") as string
    const role = formData.get("role") as string

    const validation = addStaffSchema.safeParse({ email, role })
    if (!validation.success) {
        return { error: validation.error.errors[0].message }
    }

    // 1. Get current user's entity context and verify ownership
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (!profile) return { error: "Profile not found" }

    let table = ""
    let entityIdField = ""
    let entityId = ""

    if (profile.role === "branch") {
        const { data } = await supabase.from("branch_users").select("branch_id, role").eq("user_id", user.id).single()
        if (data?.role !== "owner") return { error: "Hanya owner yang dapat menambahkan staff" }
        table = "branch_users"
        entityIdField = "branch_id"
        entityId = data.branch_id
    } else if (profile.role === "organization") {
        const { data } = await supabase.from("organization_users").select("organization_id, role").eq("user_id", user.id).single()
        if (data?.role !== "owner") return { error: "Hanya owner yang dapat menambahkan staff" }
        table = "organization_users"
        entityIdField = "organization_id"
        entityId = data.organization_id
    } else if (profile.role === "school") {
        const { data } = await supabase.from("school_users").select("school_id, role").eq("user_id", user.id).single()
        if (data?.role !== "owner") return { error: "Hanya owner yang dapat menambahkan staff" }
        table = "school_users"
        entityIdField = "school_id"
        entityId = data.school_id
    } else if (profile.role === "supplier") {
        const { data } = await supabase.from("supplier_users").select("supplier_id, role").eq("user_id", user.id).single()
        if (data?.role !== "owner") return { error: "Hanya owner yang dapat menambahkan staff" }
        table = "supplier_users"
        entityIdField = "supplier_id"
        entityId = data.supplier_id
    } else {
        return { error: "Role tidak valid untuk operasi ini" }
    }

    // 2. Find target user by email
    const { data: targetUser } = await supabase.from("profiles").select("id").eq("email", email).single()

    if (!targetUser) {
        return { error: "User dengan email tersebut tidak ditemukan dalam sistem." }
    }

    // 3. Check if already added
    const { data: existingEntry } = await supabase
        .from(table)
        .select("id")
        .eq(entityIdField, entityId)
        .eq("user_id", targetUser.id)
        .single()

    if (existingEntry) {
        return { error: "User sudah terdaftar sebagai staff di sini." }
    }

    // 4. Insert
    const { error: insertError } = await supabase.from(table).insert({
        [entityIdField]: entityId,
        user_id: targetUser.id,
        role: role,
        is_active: true, // Default to true
    })

    if (insertError) {
        console.error(insertError)
        return { error: "Gagal menambahkan staff" }
    }

    revalidatePath("/staff")
    return { success: true }
}

export async function removeStaff(staffId: string) { // staffId is the ID from the *_users table, NOT user_id
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    // 1. Identify context
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (!profile) return { error: "Profile not found" }

    let table = ""
    let entityIdField = ""
    let entityId = ""

    // Helper to check owner rights
    const checkOwner = async (currTable: string, currField: string) => {
        const { data } = await supabase.from(currTable).select(`${currField}, role`).eq("user_id", user.id).single()
        if (data?.role !== "owner") throw new Error("Unauthorized")
        return data[currField]
    }

    try {
        if (profile.role === "branch") {
            table = "branch_users"
            entityIdField = "branch_id"
        } else if (profile.role === "organization") {
            table = "organization_users"
            entityIdField = "organization_id"
        } else if (profile.role === "school") {
            table = "school_users"
            entityIdField = "school_id"
        } else if (profile.role === "supplier") {
            table = "supplier_users"
            entityIdField = "supplier_id"
        } else {
            return { error: "Invalid role" }
        }
        entityId = await checkOwner(table, entityIdField)
    } catch (e) {
        return { error: "Hanya owner yang dapat menghapus staff" }
    }

    // 2. Verify target is in the same entity and NOT the current user
    const { data: targetEntry } = await supabase.from(table).select(`user_id, ${entityIdField}`).eq("id", staffId).single()

    if (!targetEntry) return { error: "Data staff tidak ditemukan" }

    // Safety check: Don't allow deleting from other entities (though ID is unique UUID usually)
    // Dynamic property access needs casting or careful handling, but here 'entityIdField' is string
    // @ts-ignore
    if (targetEntry[Object.keys(targetEntry).find(k => k.includes('_id') && k !== 'user_id')] !== entityId) {
        // A bit hacky key finding, better to use the variable
    }

    // Better way:
    // @ts-ignore
    const targetEntityId = targetEntry[entityIdField as keyof typeof targetEntry];
    if (targetEntityId !== entityId) {
        return { error: "Unauthorized access to this resource" }
    }

    if (targetEntry.user_id === user.id) {
        return { error: "Anda tidak dapat menghapus diri sendiri" }
    }

    // 3. Delete
    const { error } = await supabase.from(table).delete().eq("id", staffId)
    if (error) return { error: "Gagal menghapus staff" }

    revalidatePath("/staff")
    return { success: true }
}

export async function updateStaff(staffId: string, newRole: string, isActive: boolean) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    // 1. Identify context
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (!profile) return { error: "Profile not found" }

    let table = ""
    let entityIdField = ""
    let entityId = ""

    // Helper to check owner rights
    const checkOwner = async (currTable: string, currField: string) => {
        const { data } = await supabase.from(currTable).select(`${currField}, role`).eq("user_id", user.id).single()
        if (data?.role !== "owner") throw new Error("Unauthorized")
        return data[currField]
    }

    try {
        if (profile.role === "branch") {
            table = "branch_users"
            entityId = await checkOwner("branch_users", "branch_id")
        } else if (profile.role === "organization") {
            table = "organization_users"
            entityId = await checkOwner("organization_users", "organization_id")
        } else if (profile.role === "school") {
            table = "school_users"
            entityId = await checkOwner("school_users", "school_id")
        } else if (profile.role === "supplier") {
            table = "supplier_users"
            entityId = await checkOwner("supplier_users", "supplier_id")
        } else {
            return { error: "Invalid role" }
        }
    } catch (e) {
        return { error: "Hanya owner yang dapat mengubah role staff" }
    }

    // 2. Verify target and update
    const { data: targetEntry } = await supabase.from(table).select(`user_id, ${entityIdField}`).eq("id", staffId).single()
    if (!targetEntry) return { error: "Data staff tidak ditemukan" }

    // @ts-ignore
    const targetEntityId = targetEntry[entityIdField as keyof typeof targetEntry];
    if (targetEntityId !== entityId) {
        return { error: "Unauthorized access" }
    }

    if (targetEntry.user_id === user.id) {
        // Prevent changing own role, but maybe allow deactivating self? safely no.
        if (newRole && newRole !== targetEntry.role) {
            return { error: "Anda tidak dapat mengubah role anda sendiri" }
        }
    }

    const updates: any = {}
    if (newRole) updates.role = newRole
    if (isActive !== undefined) updates.is_active = isActive

    const { error } = await supabase.from(table).update(updates).eq("id", staffId)
    if (error) return { error: "Gagal mengupdate data staff" }

    revalidatePath("/staff")
    return { success: true }
}
