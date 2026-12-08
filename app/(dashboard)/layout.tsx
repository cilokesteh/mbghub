import type React from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Sidebar } from "@/components/dashboard/sidebar"
import { Header } from "@/components/dashboard/header"
import type { Profile } from "@/lib/types/database"
import { MobileAlert } from "@/components/mobile-alert"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect("/auth/login")
  }

  // Fetch user profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  // Trial / subscription gate (admins are never gated)
  const trialEnds = profile?.trial_ends_at ? new Date(profile.trial_ends_at) : null
  const trialExpired = trialEnds !== null && trialEnds.getTime() < Date.now()
  if (profile?.role !== "admin" && (profile?.plan === "suspended" || profile?.plan === "expired" || trialExpired)) {
    redirect("/trial-expired")
  }
  const trialDaysLeft = trialEnds ? Math.ceil((trialEnds.getTime() - Date.now()) / 86_400_000) : null

  // Fetch notifications
  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10)

  // Fetch supplier_id if user is a supplier
  let supplierId: string | null = null
  let branchRole: string | null = null

  if (profile?.role === "supplier") {
    const { data: supplierUser } = await supabase
      .from("supplier_users")
      .select("supplier_id")
      .eq("user_id", user.id)
      .single()

    if (supplierUser) {
      supplierId = supplierUser.supplier_id
    }
  } else if (profile?.role === "branch") {
    const { data: branchUser } = await supabase
      .from("branch_users")
      .select("role")
      .eq("user_id", user.id)
      .single()

    if (branchUser) {
      branchRole = branchUser.role
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar user={profile as Profile | null} supplierId={supplierId} branchRole={branchRole} />
      <div className="lg:pl-64">
        <Header user={profile as Profile | null} notifications={notifications || []} trialDaysLeft={trialDaysLeft} plan={profile?.plan ?? null} />
        <main className="p-6">{children}</main>
      </div>
      <MobileAlert />
    </div>
  )
}
