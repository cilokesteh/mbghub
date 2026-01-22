"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { User, Mail, Shield, LogOut, Save } from "lucide-react"

type Profile = {
  id: string
  email: string
  full_name: string | null
  role: string
  branch_id: string | null
  branches: { name: string } | null
}

export default function SettingsPage() {
  const router = useRouter()
  const supabase = createBrowserClient()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [fullName, setFullName] = useState("")

  useEffect(() => {
    async function fetchProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from("users")
        .select("id, email, full_name, role, branch_id, branches (name)")
        .eq("id", user.id)
        .single()

      if (data) {
        setProfile(data as unknown as Profile)
        setFullName(data.full_name || "")
      }
      setLoading(false)
    }
    fetchProfile()
  }, [supabase])

  async function handleSave() {
    if (!profile) return
    setSaving(true)

    await supabase.from("users").update({ full_name: fullName }).eq("id", profile.id)

    setProfile((prev) => (prev ? { ...prev, full_name: fullName } : null))
    setSaving(false)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push("/auth/login")
  }

  if (loading) {
    return <div className="flex items-center justify-center py-12 text-muted-foreground">Loading settings...</div>
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Pengaturan</h1>
        <p className="text-muted-foreground">Kelola pengaturan akun dan preferensi Anda</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Informasi Profil
          </CardTitle>
          <CardDescription>Perbarui informasi pribadi Anda</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="fullName">Nama Lengkap</Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masukkan nama lengkap"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{profile?.email}</span>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-fit">
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Peran & Izin
          </CardTitle>
          <CardDescription>Peran akun dan cabang yang ditugaskan</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Peran</p>
              <p className="text-sm text-muted-foreground">Tingkat akses sistem Anda</p>
            </div>
            <Badge variant="secondary" className="capitalize">
              {profile?.role?.replace("_", " ")}
            </Badge>
          </div>
          {profile?.branch_id && (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Cabang Ditugaskan</p>
                <p className="text-sm text-muted-foreground">Lokasi utama Anda</p>
              </div>
              <Badge variant="outline">{profile.branches?.name || "Tidak Diketahui"}</Badge>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-destructive">Area Berbahaya</CardTitle>
          <CardDescription>Tindakan akun yang tidak dapat dibatalkan</CardDescription>
        </CardHeader>
        <CardContent>
          <Separator className="mb-4" />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Keluar</p>
              <p className="text-sm text-muted-foreground">Keluar dari akun Anda</p>
            </div>
            <Button variant="destructive" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Keluar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
