"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export async function forgotPassword(formData: FormData) {
    const email = formData.get("email") as string
    const supabase = await createClient()

    // Always return success even if email doesn't exist for security
    // But for this app, we might want to know if it failed for other reasons
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || "http://localhost:3000"}/auth/reset-password`,
    })

    if (error) {
        return { error: error.message }
    }

    return { success: "Check your email for the password reset link" }
}
