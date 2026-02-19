"use client"

import { useState, useActionState } from "react"
import { useFormStatus } from "react-dom"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, MapPin } from "lucide-react"
import Link from "next/link"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useEffect } from "react"
import { createBranch, getUserRole, getOrganizations, getProvinces, getCities, getDistricts, getSubdistricts } from "./actions"
import dynamic from "next/dynamic"

const MapPicker = dynamic(() => import("@/components/ui/map-picker"), {
  ssr: false,
  loading: () => <div className="h-[300px] w-full bg-muted animate-pulse rounded-md" />
})

export default function NewBranchPage() {
  const router = useRouter()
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
    latitude: "-6.2088",
    longitude: "106.8456",
    timezone: "Asia/Jakarta",
    is_active: true,
    organization_id: "",
  })

  const [mapCenter, setMapCenter] = useState({ lat: -6.2088, lng: 106.8456 })
  const [isGeocoding, setIsGeocoding] = useState(false)

  // State for populating dropdowns
  const [provinces, setProvinces] = useState<{ id: string; name: string }[]>([])
  const [cities, setCities] = useState<{ id: string; name: string }[]>([])
  const [districts, setDistricts] = useState<{ id: string; name: string }[]>([])
  const [subdistricts, setSubdistricts] = useState<{ id: string; name: string }[]>([])
  const [organizations, setOrganizations] = useState<{ id: string; name: string }[]>([])

  const [userRole, setUserRole] = useState<string | null>(null)

  const [isLoading, setIsLoading] = useState(false) // Local loading state for fetching data, submit loading is handled by form status if we used useFormStatus, but we are using controlled submit wrapper here for now or standard form action.

  // We'll use a wrapper to submit the form data to server action
  // to avoid large refactor of controlled inputs into native form inputs with hidden fields for everything right now,
  // although switching to native form inputs is better for server actions.
  // Given the complexity of dependent dropdowns, we will stick to controlled state and append to FormData.

  const [state, formAction] = useActionState(createBranch, null)

  useEffect(() => {
    async function getUser() {
      const role = await getUserRole()
      if (role) setUserRole(role)
    }
    async function fetchData() {
      const orgData = await getOrganizations()
      setOrganizations(orgData)

      const provData = await getProvinces()
      setProvinces(provData)
    }
    getUser()
    fetchData()
  }, [])

  // Handle Location Changes
  const handleProvinceChange = async (provinceId: string) => {
    setFormData(prev => ({ ...prev, province_id: provinceId, city_id: "", district_id: "", subdistrict_id: "" }))
    setCities([])
    setDistricts([])
    setSubdistricts([])

    const data = await getCities(provinceId)
    setCities(data)
  }

  const handleCityChange = async (cityId: string) => {
    setFormData(prev => ({ ...prev, city_id: cityId, district_id: "", subdistrict_id: "" }))
    setDistricts([])
    setSubdistricts([])

    const data = await getDistricts(cityId)
    setDistricts(data)
  }

  const handleDistrictChange = async (districtId: string) => {
    setFormData(prev => ({ ...prev, district_id: districtId, subdistrict_id: "" }))
    setSubdistricts([])

    const data = await getSubdistricts(districtId)
    setSubdistricts(data)
  }

  // Get names for hidden inputs
  const provinceName = provinces.find(p => p.id === formData.province_id)?.name || ""
  const cityName = cities.find(c => c.id === formData.city_id)?.name || ""
  const districtName = districts.find(d => d.id === formData.district_id)?.name || ""
  const subdistrictName = subdistricts.find(s => s.id === formData.subdistrict_id)?.name || ""

  // Auto-update map center based on location selection
  useEffect(() => {
    const fetchCoordinates = async () => {
      if (!provinceName && !cityName) return

      setIsGeocoding(true)
      const queryParts = []
      if (subdistrictName) queryParts.push(subdistrictName)
      if (districtName) queryParts.push(districtName)
      if (cityName) queryParts.push(cityName)
      if (provinceName) queryParts.push(provinceName)
      queryParts.push("Indonesia")

      const query = queryParts.join(", ")

      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`)
        const data = await response.json()

        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat)
          const lon = parseFloat(data[0].lon)
          setMapCenter({ lat, lng: lon })
          setFormData(prev => ({ ...prev, latitude: String(lat), longitude: String(lon) }))
        }
      } catch (error) {
        console.error("Geocoding error:", error)
      } finally {
        setIsGeocoding(false)
      }
    }

    // Debounce
    const timer = setTimeout(() => {
      fetchCoordinates()
    }, 1000)

    return () => clearTimeout(timer)
  }, [provinceName, cityName, districtName, subdistrictName])

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {userRole !== "branch" && (
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tambah SPPG Baru</h1>
          <p className="text-muted-foreground">Buat lokasi SPPG baru untuk bisnis Anda</p>
        </div>
      </div>

      <form action={formAction}>
        {/* Hidden inputs to pass state to server action */}
        <input type="hidden" name="province" value={provinceName} />
        <input type="hidden" name="city" value={cityName} />
        <input type="hidden" name="district" value={districtName} />
        <input type="hidden" name="subdistrict" value={subdistrictName} />
        <input type="hidden" name="is_active" value={String(formData.is_active)} />

        {/* Only include organization_id if user is NOT organization role (so others can select) */}
        {/* Actually, if user IS organization role, we intentionally omit this field so backend lookup takes over. */}
        {/* If user is NOT organization role, we include the selected value. */}
        {userRole !== "organization" && (
          <input type="hidden" name="organization_id" value={formData.organization_id} />
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Informasi Dasar</CardTitle>
              <CardDescription>Masukkan detail SPPG</CardDescription>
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
                <Label htmlFor="name">Nama SPPG *</Label>
                <Input
                  id="name"
                  name="name"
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
                  name="address"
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
                  <input type="hidden" name="province_id" value={formData.province_id} />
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
                  <input type="hidden" name="city_id" value={formData.city_id} />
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
                  <input type="hidden" name="district_id" value={formData.district_id} />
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
                  name="phone"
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
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="cabang@perusahaan.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Lokasi Peta *</Label>
                <div className="rounded-md border overflow-hidden">
                  <MapPicker
                    center={mapCenter}
                    zoom={15}
                    onLocationSelect={(lat, lng) => setFormData(prev => ({ ...prev, latitude: String(lat), longitude: String(lng) }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground mt-2">
                  <div className="flex flex-col">
                    <span>Latitude:</span>
                    <span className="font-mono">{parseFloat(formData.latitude).toFixed(6)}</span>
                    <input type="hidden" name="latitude" value={formData.latitude} />
                  </div>
                  <div className="flex flex-col">
                    <span>Longitude:</span>
                    <span className="font-mono">{parseFloat(formData.longitude).toFixed(6)}</span>
                    <input type="hidden" name="longitude" value={formData.longitude} />
                  </div>
                </div>
                {isGeocoding && <p className="text-xs text-yellow-600 animate-pulse">Sedang mencari lokasi...</p>}
                <input type="hidden" name="timezone" value={formData.timezone} />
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

        {state?.error && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</div>}

        <div className="mt-6 flex items-center gap-4">
          <SubmitButton />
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

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Membuat...
        </>
      ) : (
        "Buat SPPG"
      )}
    </Button>
  )
}
