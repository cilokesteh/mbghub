"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, MapPin } from "lucide-react"
import Link from "next/link"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useEffect } from "react"

export default function NewBranchPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
    latitude: "",
    longitude: "",
    timezone: "Asia/Jakarta",
    is_active: true,
    organization_id: "",
  })
  const [organizations, setOrganizations] = useState<{ id: string; name: string }[]>([])

  const [userRole, setUserRole] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  const supabase = createClient()

  useEffect(() => {
    async function getUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single()
        if (data) setUserRole(data.role)
      }
    }
    getUser()
  }, [])

  useEffect(() => {
    async function fetchData() {
      const { data: orgData } = await supabase.from("organizations").select("id, name").eq("is_active", true).order("name")
      if (orgData) setOrganizations(orgData)

      const { data: provData } = await supabase.from("provinces").select("id, name").order("name")
      if (provData) setProvinces(provData)
    }
    fetchData()
  }, [])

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    // Validate coordinates
    const lat = Number.parseFloat(formData.latitude)
    const lng = Number.parseFloat(formData.longitude)

    if (isNaN(lat) || isNaN(lng)) {
      setError("Harap masukkan koordinat yang valid")
      setIsLoading(false)
      return
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError("Koordinat di luar jangkauan")
      setIsLoading(false)
      return
    }

    try {
      // Get names for the IDs to populate text columns
      const provinceName = provinces.find(p => p.id === formData.province_id)?.name || ""
      const cityName = cities.find(c => c.id === formData.city_id)?.name || ""
      const districtName = districts.find(d => d.id === formData.district_id)?.name || ""
      const subdistrictName = subdistricts.find(s => s.id === formData.subdistrict_id)?.name || ""

      // Use direct insert or similar pattern as organization
      // Note: user mentioned rpc create_branch_with_coords, but also that we extended columns.
      // Better to use direct insert to ensure all fields are mapped correctly if RPC is outdated.
      // Checking the existing code, RPC `create_branch_with_coords` was used as primary, followed by direct insert fallback.
      // Since we added new columns, the RPC might not cover them unless updated.
      // We will perform direct insert which is safer for these new columns.

      const { data: newBranch, error: insertError } = await supabase.from("branches").insert({
        name: formData.name,
        address: formData.address,
        subdistrict_id: formData.subdistrict_id || null,
        district_id: formData.district_id || null,
        city_id: formData.city_id || null,
        province_id: formData.province_id || null,
        subdistrict: subdistrictName,
        district: districtName,
        city: cityName,
        province: provinceName,
        country: formData.country,
        phone: formData.phone,
        email: formData.email,
        coords: `SRID=4326;POINT(${lng} ${lat})`,
        timezone: formData.timezone,
        is_active: formData.is_active,
        organization_id: formData.organization_id || null,
      })
        .select("id")
        .single()

      if (insertError) throw insertError

      // Add user to branch_users if successful and user has relevant role
      if (newBranch && userId) {
        // We typically add the user if they are a branch role, but maybe not if they are admin/org?
        // Following supplier logic: userRole === "supplier"
        // Here, we check if the user is one of the branch roles.
        const isBranchRole = ["head_branch", "nutritionist_branch", "accountant_branch"].includes(userRole || "")

        if (isBranchRole) {
          const { error: userError } = await supabase.from("branch_users").insert({
            branch_id: newBranch.id,
            user_id: userId,
            role: "owner" // Defaulting to owner for the creator
          })

          if (userError) {
            console.error("Error linking user to branch:", userError)
          }
        }
      }

      router.push("/branches")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat SPPG")
      console.log(err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/branches">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tambah SPPG Baru</h1>
          <p className="text-muted-foreground">Buat lokasi SPPG baru untuk bisnis Anda</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Informasi Dasar</CardTitle>
              <CardDescription>Masukkan detail SPPG</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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

              <div className="grid gap-2">
                <Label htmlFor="name">Nama SPPG *</Label>
                <Input
                  id="name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="misal: MBGHub Jakarta Pusat"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="address">Alamat</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Alamat jalan"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="province">Provinsi *</Label>
                  <Select value={formData.province_id} onValueChange={handleProvinceChange} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Provinsi" />
                    </SelectTrigger>
                    <SelectContent>
                      {provinces.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="city">Kota/Kabupaten *</Label>
                  <Select value={formData.city_id} onValueChange={handleCityChange} disabled={!formData.province_id} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Kota" />
                    </SelectTrigger>
                    <SelectContent>
                      {cities.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="district">Kecamatan</Label>
                  <Select value={formData.district_id} onValueChange={handleDistrictChange} disabled={!formData.city_id}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Kecamatan" />
                    </SelectTrigger>
                    <SelectContent>
                      {districts.map((d) => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="subdistrict">Kelurahan/Desa</Label>
                  <Select value={formData.subdistrict_id} onValueChange={(val) => setFormData({ ...formData, subdistrict_id: val })} disabled={!formData.district_id}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Kelurahan" />
                    </SelectTrigger>
                    <SelectContent>
                      {subdistricts.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="country">Negara</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Contact & Location */}
          <Card>
            <CardHeader>
              <CardTitle>Kontak & Lokasi</CardTitle>
              <CardDescription>Detail kontak dan koordinat</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="phone">Telepon</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+62-21-5551234"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="cabang@perusahaan.com"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="latitude">Latitude *</Label>
                  <Input
                    id="latitude"
                    required
                    type="number"
                    step="any"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                    placeholder="-6.2088"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="longitude">Longitude *</Label>
                  <Input
                    id="longitude"
                    required
                    type="number"
                    step="any"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                    placeholder="106.8456"
                  />
                </div>
              </div>
              <div className="rounded-lg border border-border p-3 bg-muted/50">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>Tips: Gunakan Google Maps untuk mencari koordinat</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="active">Status</Label>
                  <p className="text-sm text-muted-foreground">Aktifkan SPPG ini untuk operasi</p>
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

        {error && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

        <div className="mt-6 flex items-center gap-4">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Membuat...
              </>
            ) : (
              "Buat SPPG"
            )}
          </Button>
          <Link href="/branches">
            <Button type="button" variant="outline">
              Batal
            </Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
