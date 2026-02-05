"use client"

import { useState, useEffect, use, useActionState } from "react"
import { useFormStatus } from "react-dom"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, MapPin, Trash2 } from "lucide-react"
import Link from "next/link"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { updateBranch, getBranchInitialData, getLocations, deleteBranch } from "./actions"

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
  // Local loading for data fetching. Submission loading handled by form status.
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)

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

  const updateBranchWithId = updateBranch.bind(null, id)
  const [state, formAction] = useActionState(updateBranchWithId, null)

  useEffect(() => {
    async function init() {
      setIsLoading(true)
      setFetchError(null)
      try {
        const data = await getBranchInitialData(id)
        if (data.error) {
          setFetchError(data.error)
          return
        }

        if (data.userRole) setUserRole(data.userRole)
        if (data.provinces) setProvinces(data.provinces)
        if (data.organizations) setOrganizations(data.organizations)
        if (data.cities) setCities(data.cities)
        if (data.districts) setDistricts(data.districts)
        if (data.subdistricts) setSubdistricts(data.subdistricts)

        if (data.branch) {
          setFormData({
            name: data.branch.name || "",
            address: data.branch.address || "",
            subdistrict_id: data.branch.subdistrict_id || "",
            district_id: data.branch.district_id || "",
            city_id: data.branch.city_id || "",
            province_id: data.branch.province_id || "",
            country: data.branch.country || "Indonesia",
            phone: data.branch.phone || "",
            email: data.branch.email || "",
            timezone: data.branch.timezone || "Asia/Jakarta",
            is_active: data.branch.is_active ?? true,
            organization_id: data.branch.organization_id || "",
          })
        }

      } catch (err) {
        console.error(err)
        setFetchError("Failed to load branch data")
      } finally {
        setIsLoading(false)
      }
    }

    init()
  }, [id])

  // Handle Location Changes
  const handleProvinceChange = async (provinceId: string) => {
    setFormData(prev => ({ ...prev, province_id: provinceId, city_id: "", district_id: "", subdistrict_id: "" }))
    setCities([])
    setDistricts([])
    setSubdistricts([])

    const data = await getLocations('city', provinceId)
    if (data) setCities(data)
  }

  const handleCityChange = async (cityId: string) => {
    setFormData(prev => ({ ...prev, city_id: cityId, district_id: "", subdistrict_id: "" }))
    setDistricts([])
    setSubdistricts([])

    const data = await getLocations('district', cityId)
    if (data) setDistricts(data)
  }

  const handleDistrictChange = async (districtId: string) => {
    setFormData(prev => ({ ...prev, district_id: districtId, subdistrict_id: "" }))
    setSubdistricts([])

    const data = await getLocations('subdistrict', districtId)
    if (data) setSubdistricts(data)
  }


  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const result = await deleteBranch(id)
      if (result?.error) {
        alert(result.error)
        setIsDeleting(false)
      }
      // If success, redirect happens in server action
    } catch (err) {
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

  if (fetchError) {
    return (
      <div className="p-8 text-center text-destructive">
        <h2 className="text-lg font-bold">Error</h2>
        <p>{fetchError}</p>
        <Link href="/branches">
          <Button variant="outline" className="mt-4">Back to Branches</Button>
        </Link>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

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
