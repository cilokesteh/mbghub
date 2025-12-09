import { createServerClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { UsersClient } from "./client"

export default async function UsersPage() {
  const supabase = await createServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/auth/login")
  }

  // Check if user is admin
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

  if (profile?.role !== "super_admin" && profile?.role !== "procurement_admin") {
    redirect("/dashboard")
  }

  // Fetch all users with their branch info
  const { data: users } = await supabase
    .from("profiles")
    .select(`
      *,
      branch:branches(id, name)
    `)
    .order("created_at", { ascending: false })

  // Fetch branches for the form
  const { data: branches } = await supabase.from("branches").select("id, name").eq("is_active", true).order("name")

  return <UsersClient users={users || []} branches={branches || []} currentUserRole={profile?.role} />
}
