"use client"

import type React from "react"

import { useState, useEffect, use, useActionState } from "react"
import { useFormStatus } from "react-dom"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, MapPin, Trash2 } from "lucide-react"
import Link from "next/link"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { updateBranch } from "./actions"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export default function EditBranchPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  // Local loading for data fetching. Submission loading handled by form status.
  const [isLoading, setIsLoading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  // const [error, setError] = useState<string | null>(null) // Replaced by action state error

  // Location Data States
  const [provinces, setProvinces] = useState<{ id: string; name: string }[]>([])
  const [cities, setCities] = useState<{ id: string; name: string }[]>([])
  const [districts, setDistricts] = useState<{ id: string; name: string }[]>([])
  const [subdistricts, setSubdistricts] = useState<{ id: string; name: string }[]>([])

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    subdistrict_id: "",
    district_id: "",
    city_id: "",
    province_id: "",
    country: "Indonesia",
    phone: "",
    email: "",
    timezone: "Asia/Jakarta",
    is_active: true,
    organization_id: "",
  })
  const [organizations, setOrganizations] = useState<{ id: string; name: string }[]>([])
  const [userRole, setUserRole] = useState<string | null>(null)

  const supabase = createClient()

  const updateBranchWithId = updateBranch.bind(null, id)
  const [state, formAction] = useActionState(updateBranchWithId, null)

  useEffect(() => {
    async function fetchData() {
      // Check ownership first
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (profile) setUserRole(profile.role)

        if (profile?.role === "organization") {
          const { data: orgUser } = await supabase
            .from("organization_users")
            .select("organization_id")
            .eq("user_id", user.id)
            .single()

          // We need to fetch the branch to check organization_id early
          const { data: checkBranch } = await supabase.from("branches").select("organization_id").eq("id", id).single()

          if (checkBranch && checkBranch.organization_id !== orgUser?.organization_id) {
            router.push("/branches")
            return
          }
        }
      }

      // Load provinces first
      const { data: provData } = await supabase.from("provinces").select("id, name").order("name")
      if (provData) setProvinces(provData)

      const { data: orgData } = await supabase.from("organizations").select("id, name").eq("is_active", true).order("name")
      if (orgData) setOrganizations(orgData)

      // Load Branch
      const { data: branch } = await supabase.from("branches").select("*").eq("id", id).single()

      if (branch) {
        setFormData({
          name: branch.name || "",
          address: branch.address || "",
          subdistrict_id: branch.subdistrict_id || "",
          district_id: branch.district_id || "",
          city_id: branch.city_id || "",
          province_id: branch.province_id || "",
          country: branch.country || "Indonesia",
          phone: branch.phone || "",
          email: branch.email || "",
          timezone: branch.timezone || "Asia/Jakarta",
          is_active: branch.is_active ?? true,
          organization_id: branch.organization_id || "",
        })

        // Cascade Load
        if (branch.province_id) {
          const { data: cityData } = await supabase.from("cities").select("id, name").eq("province_id", branch.province_id).order("name")
          if (cityData) setCities(cityData)
        }

        if (branch.city_id) {
          const { data: distData } = await supabase.from("districts").select("id, name").eq("city_id", branch.city_id).order("name")
          if (distData) setDistricts(distData)
        }

        if (branch.district_id) {
          const { data: subData } = await supabase.from("subdistricts").select("id, name").eq("district_id", branch.district_id).order("name")
          if (subData) setSubdistricts(subData)
        }
      }
    }

    fetchData()
  }, [id])

  // Handle Location Changes
  const handleProvinceChange = async (provinceId: string) => {
    setFormData(prev => ({ ...prev, province_id: provinceId, city_id: "", district_id: "", subdistrict_id: "" }))
    setCities([])
    setDistricts([])
    setSubdistricts([])

    const { data } = await supabase.from("cities").select("id, name").eq("province_id", provinceId).order("name")
    if (data) setCities(data)
  }

  const handleCityChange = async (cityId: string) => {
    setFormData(prev => ({ ...prev, city_id: cityId, district_id: "", subdistrict_id: "" }))
    setDistricts([])
    setSubdistricts([])

    const { data } = await supabase.from("districts").select("id, name").eq("city_id", cityId).order("name")
    if (data) setDistricts(data)
  }

  const handleDistrictChange = async (districtId: string) => {
    setFormData(prev => ({ ...prev, district_id: districtId, subdistrict_id: "" }))
    setSubdistricts([])

    const { data } = await supabase.from("subdistricts").select("id, name").eq("district_id", districtId).order("name")
    if (data) setSubdistricts(data)
  }

  // const handleSubmit is removed in favor of Server Action

  const handleDelete = async () => {
    setIsDeleting(true)
    const supabase = createClient()

    try {
      const { error: deleteError } = await supabase.from("branches").delete().eq("id", id)

      if (deleteError) throw deleteError

      router.push("/branches")
      router.refresh()
    } catch (err) {
      //   setError(err instanceof Error ? err.message : "Gagal menghapus cabang")
      // Since we removed local error state for submission, we might need to alert or re-add it.
      // For simplicity, we can use window.alert or console error since this is distinct from the form update action.
      console.error(err)
      alert("Gagal menghapus cabang")
      setIsDeleting(false)
    }
  }

  // Get names for hidden inputs
  const provinceName = provinces.find(p => p.id === formData.province_id)?.name || ""
  const cityName = cities.find(c => c.id === formData.city_id)?.name || ""
  const districtName = districts.find(d => d.id === formData.district_id)?.name || ""
  const subdistrictName = subdistricts.find(s => s.id === formData.subdistrict_id)?.name || ""

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/branches/${id}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Ubah Cabang</h1>
            <p className="text-muted-foreground">Perbarui informasi cabang</p>
          </div>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <Trash2 className="mr-2 h-4 w-4" />
              Hapus
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus Cabang</AlertDialogTitle>
              <AlertDialogDescription>
                Apakah Anda yakin ingin menghapus cabang ini? Tindakan ini tidak dapat dibatalkan dan akan menghapus semua data terkait.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive hover:bg-destructive/90"
              >
                {isDeleting ? "Menghapus..." : "Hapus"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <form action={formAction}>
        {/* Hidden Inputs */}
        <input type="hidden" name="province" value={provinceName} />
        <input type="hidden" name="city" value={cityName} />
        <input type="hidden" name="district" value={districtName} />
        <input type="hidden" name="subdistrict" value={subdistrictName} />
        <input type="hidden" name="is_active" value={String(formData.is_active)} />
        <input type="hidden" name="timezone" value={formData.timezone} />

        {userRole !== "organization" && (
          <input type="hidden" name="organization_id" value={formData.organization_id} />
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Informasi Dasar</CardTitle>
              <CardDescription>Perbarui detail cabang</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">

              {userRole !== "organization" && (
                <div className="grid gap-2">
                  <Label htmlFor="organization">Yayasan (Opsional)</Label>
                  <Select
                    value={formData.organization_id}
                    onValueChange={(value) => setFormData({ ...formData, organization_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Yayasan" />
                    </SelectTrigger>
                    <SelectContent>
                      {organizations.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid gap-2">
                <Label htmlFor="name">Nama Cabang *</Label>
                <Input
                  id="name"
                  name="name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="address">Alamat</Label>
                <Input
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="province">Provinsi *</Label>
                  <Select
                    key={`province-${provinces.length}`}
                    value={formData.province_id}
                    onValueChange={handleProvinceChange}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Provinsi" />
                    </SelectTrigger>
                    <SelectContent>
                      {provinces.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="province_id" value={formData.province_id} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="city">Kota/Kabupaten *</Label>
                  <Select
                    key={`city-${cities.length}-${formData.province_id}`}
                    value={formData.city_id}
                    onValueChange={handleCityChange}
                    disabled={!formData.province_id}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Kota" />
                    </SelectTrigger>
                    <SelectContent>
                      {cities.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="city_id" value={formData.city_id} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="district">Kecamatan</Label>
                  <Select
                    key={`district-${districts.length}-${formData.city_id}`}
                    value={formData.district_id}
                    onValueChange={handleDistrictChange}
                    disabled={!formData.city_id}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Kecamatan" />
                    </SelectTrigger>
                    <SelectContent>
                      {districts.map((d) => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="district_id" value={formData.district_id} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="subdistrict">Kelurahan/Desa</Label>
                  <Select
                    key={`subdistrict-${subdistricts.length}-${formData.district_id}`}
                    value={formData.subdistrict_id}
                    onValueChange={(val) => setFormData({ ...formData, subdistrict_id: val })}
                    disabled={!formData.district_id}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Kelurahan" />
                    </SelectTrigger>
                    <SelectContent>
                      {subdistricts.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="subdistrict_id" value={formData.subdistrict_id} />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="country">Negara</Label>
                <Input
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Contact & Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Kontak & Pengaturan</CardTitle>
              <CardDescription>Detail kontak dan preferensi</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="phone">Telepon</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="rounded-lg border border-border p-3 bg-muted/50">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>Koordinat lokasi tidak dapat diubah secara langsung</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="active">Status Aktif</Label>
                  <p className="text-sm text-muted-foreground">Aktifkan cabang ini untuk operasi</p>
                </div>
                <Switch
                  id="active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {state?.error && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</div>}

        <div className="mt-6 flex items-center gap-4">
          <SubmitButton />
          <Link href={`/branches/${id}`}>
            <Button type="button" variant="outline">
              Batal
            </Button>
          </Link>
        </div>
      </form>
    </div>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Menyimpan...
        </>
      ) : (
        "Simpan Perubahan"
      )}
    </Button>
  )
}
