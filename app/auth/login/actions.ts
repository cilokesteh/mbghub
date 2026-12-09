"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export async function login(formData: FormData) {
    const email = formData.get("email") as string
    const password = formData.get("password") as string
    const supabase = await createClient()

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        return { error: pesanError(error.message) }
    }

    redirect("/dashboard")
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
