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

    const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `https://motion-supplylink.vercel.app/dashboard`,
            data: {
                full_name: fullName,
                role: role,
            },
        },
    })

    if (error) {
        return { error: pesanError(error.message) }
    }

    redirect("/auth/sign-up-success")
}

function pesanError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes("invalid login credentials")) return "Email atau kata sandi salah. Periksa kembali lalu coba lagi."
  if (m.includes("email not confirmed")) return "Email belum terkonfirmasi. Periksa kotak masuk Anda untuk tautan konfirmasi."
  if (m.includes("already registered") || m.includes("already exists")) return "Email ini sudah terdaftar. Silakan masuk."
  if (m.includes("password")) return "Kata sandi tidak memenuhi syarat. Gunakan minimal 6 karakter."
  if (m.includes("rate limit") || m.includes("too many")) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
  return "Terjadi kesalahan. Coba lagi beberapa saat."
}
