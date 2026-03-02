"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { Asset } from "@/lib/types/database"

export async function createAsset(formData: Partial<Asset>) {
    const supabase = await createClient()

    // Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    try {
        const { error } = await supabase.from("assets").insert({
            ...formData,
            created_by: user.id
        })

        if (error) throw error

        revalidatePath("/assets")
        return { success: true }
    } catch (err: any) {
        console.error("Create Asset Error:", err)
        return { error: err.message || "Failed to create asset" }
    }
}
