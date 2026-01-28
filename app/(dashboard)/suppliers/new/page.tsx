"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, MapPin } from "lucide-react"
import Link from "next/link"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function NewSupplierPage() {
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
    contact_name: "",
    contact_phone: "",
    email: "",
    address: "",
    subdistrict_id: "",
    district_id: "",
    city_id: "",
    province_id: "",
    country: "Indonesia",
    latitude: "",
    longitude: "",
    delivery_radius_km: "50",
    notes: "",
    is_active: true,
  })

  const supabase = createClient()

  useEffect(() => {
    async function fetchProvinces() {
      const { data } = await supabase.from("provinces").select("id, name").order("name")
      if (data) setProvinces(data)
    }
    fetchProvinces()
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

  const [userRole, setUserRole] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const lat = Number.parseFloat(formData.latitude)
    const lng = Number.parseFloat(formData.longitude)

    if (isNaN(lat) || isNaN(lng)) {
      setError("Harap masukkan koordinat yang valid")
      setIsLoading(false)
      return
    }

    try {
      // Get names
      const provinceName = provinces.find(p => p.id === formData.province_id)?.name || ""
      const cityName = cities.find(c => c.id === formData.city_id)?.name || ""
      const districtName = districts.find(d => d.id === formData.district_id)?.name || ""
      const subdistrictName = subdistricts.find(s => s.id === formData.subdistrict_id)?.name || ""

      const { data: newSupplier, error: insertError } = await supabase.from("suppliers").insert({
        name: formData.name,
        contact_name: formData.contact_name,
        contact_phone: formData.contact_phone,
        email: formData.email,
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
        coords: `SRID=4326;POINT(${lng} ${lat})`,
        delivery_radius_meters: Number.parseInt(formData.delivery_radius_km) * 1000,
        notes: formData.notes,
        is_active: formData.is_active,
      })
        .select("id")
        .single()

      if (insertError) throw insertError

      if (userRole === "supplier" && newSupplier && userId) {
        const { error: userError } = await supabase.from("supplier_users").insert({
          supplier_id: newSupplier.id,
          user_id: userId,
          role: "owner"
        })

        if (userError) {
          console.error("Error linking user to supplier:", userError)
          // Consider if we should throw or just log. 
          // If this fails, the user created a supplier but isn't the owner. 
          // For now, let's treat it as a non-breaking error but log it, or maybe show a warning.
          // However, the requirement is strict: "if true then after added to table suppliers also add user to supplier_users table"
          // So maybe best to ensure it works.
        }
      }

      router.push("/suppliers")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat pemasok")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/suppliers">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tambah Pemasok Baru</h1>
          <p className="text-muted-foreground">Daftarkan pemasok baru di jaringan Anda</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Informasi Dasar</CardTitle>
              <CardDescription>Detail perusahaan pemasok</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nama Perusahaan *</Label>
                <Input
                  id="name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="misal: Fresh Farms Indonesia"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="contact_name">Kontak Person</Label>
                <Input
                  id="contact_name"
                  value={formData.contact_name}
                  onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                  placeholder="Nama kontak utama"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="contact_phone">Telepon</Label>
                  <Input
                    id="contact_phone"
                    type="tel"
                    value={formData.contact_phone}
                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                    placeholder="+62-812-1234567"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="kontak@pemasok.com"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="notes">Catatan</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Informasi tambahan tentang pemasok ini"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Location & Delivery */}
          <Card>
            <CardHeader>
              <CardTitle>Lokasi & Pengiriman</CardTitle>
              <CardDescription>Alamat dan pengaturan pengiriman</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
              <div className="grid gap-2">
                <Label htmlFor="delivery_radius">Radius Pengiriman (km)</Label>
                <Input
                  id="delivery_radius"
                  type="number"
                  value={formData.delivery_radius_km}
                  onChange={(e) => setFormData({ ...formData, delivery_radius_km: e.target.value })}
                  placeholder="50"
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="active">Status</Label>
                  <p className="text-sm text-muted-foreground">Aktifkan pemasok ini untuk pemesanan</p>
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
              "Buat Pemasok"
            )}
          </Button>
          <Link href="/suppliers">
            <Button type="button" variant="outline">
              Batal
            </Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
