"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export async function signUp(formData: FormData) {
    const email = formData.get("email") as string
    const password = formData.get("password") as string
    const fullName = formData.get("fullName") as string
    const role = formData.get("role") as string
    const supabase = await createClient()

    if (password.length < 6) {
        return { error: "Kata sandi harus minimal 6 karakter" }
    }

    // Rate limit signups per email (5 per hour by default).
    const { data: allowed, error: rateError } = await supabase.rpc("check_signup_rate_limit", {
        p_identifier: `signup:${email?.toLowerCase() ?? "unknown"}`,
    })
    if (rateError) {
        console.error("Signup rate limit check failed:", rateError.message)
    } else if (allowed === false) {
        return { error: "Terlalu banyak percobaan pendaftaran. Coba lagi nanti." }
    }

    const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "https://mbghub.cilokesteh.workers.dev"}/auth/callback?next=/dashboard`,
            data: {
                full_name: fullName,
                role: role,
            },
        },
    })

    if (error) {
        return { error: error.message }
    }

    redirect("/auth/sign-up-success")
}
