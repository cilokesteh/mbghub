"use client"

import { useEffect, useState, useActionState } from "react"
import { useFormStatus } from "react-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { User, Mail, Shield, LogOut, Save, Lock as LockIcon, Loader2 } from "lucide-react"
import { getProfile, updateProfile, changePassword, signOutAction } from "./actions"

type Profile = {
  id: string
  email: string
  full_name: string | null
  role: string
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const [profileState, profileAction] = useActionState(updateProfile, null)
  const [passwordState, passwordAction] = useActionState(changePassword, null)

  useEffect(() => {
    async function fetchProfile() {
      const data = await getProfile()
      if (data.profile) {
        setProfile(data.profile as unknown as Profile)
      }
      setLoading(false)
    }
    fetchProfile()
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Pengaturan</h1>
        <p className="text-muted-foreground">Kelola pengaturan akun dan preferensi Anda</p>
      </div>

      {/* Profile Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Informasi Profil
          </CardTitle>
          <CardDescription>Perbarui informasi pribadi Anda</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={profileAction} className="flex flex-col gap-4">
            <input type="hidden" name="id" value={profile?.id || ""} />
            <div className="flex flex-col gap-2">
              <Label htmlFor="fullName">Nama Lengkap</Label>
              <Input
                id="fullName"
                name="fullName"
                defaultValue={profile?.full_name || ""}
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

            {profileState?.error && <p className="text-sm text-destructive">{profileState.error}</p>}
            {profileState?.success && <p className="text-sm text-green-600">{profileState.success}</p>}

            <ProfileSubmitButton />
          </form>
        </CardContent>
      </Card>

      {/* Password Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LockIcon className="h-5 w-5" />
            Keamanan
          </CardTitle>
          <CardDescription>Ganti kata sandi akun Anda</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={passwordAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="currentPassword">Password Saat Ini</Label>
              <Input
                id="currentPassword"
                name="currentPassword"
                type="password"
                placeholder="Masukkan password saat ini"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="newPassword">Password Baru</Label>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                placeholder="Masukkan password baru"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirmPassword">Konfirmasi Password Baru</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Ulangi password baru"
              />
            </div>

            {passwordState?.error && <p className="text-sm text-destructive">{passwordState.error}</p>}
            {passwordState?.success && <p className="text-sm text-green-600">{passwordState.success}</p>}

            <PasswordSubmitButton />
          </form>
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

            <form action={signOutAction}>
              <Button variant="destructive" type="submit">
                <LogOut className="mr-2 h-4 w-4" />
                Keluar
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function ProfileSubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending} className="w-fit">
      <Save className="mr-2 h-4 w-4" />
      {pending ? "Menyimpan..." : "Simpan Perubahan"}
    </Button>
  )
}

function PasswordSubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending} className="w-fit">
      <Save className="mr-2 h-4 w-4" />
      {pending ? "Memproses..." : "Ganti Password"}
    </Button>
  )
}
