"use client"

import { useState, useEffect, useActionState, use } from "react"
import { useFormStatus } from "react-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, Trash2 } from "lucide-react"
import Link from "next/link"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { getSchool, updateSchool, deleteSchool, getLocations } from "./actions"
import dynamic from "next/dynamic"

const MapPicker = dynamic(() => import("@/components/ui/map-picker"), {
    ssr: false,
    loading: () => <div className="h-[300px] w-full bg-muted animate-pulse rounded-md" />
})
import { useRouter } from "next/navigation"

export default function EditSchoolPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const router = useRouter()
    const { id } = use(params)
    const [isLoading, setIsLoading] = useState(true)
    const [isDeleting, setIsDeleting] = useState(false)
    const [branches, setBranches] = useState<{ id: string; name: string }[]>([])
    const [userRole, setUserRole] = useState<string | null>(null)

    // Location Data States
    const [provinces, setProvinces] = useState<{ id: string; name: string }[]>([])
    const [cities, setCities] = useState<{ id: string; name: string }[]>([])
    const [districts, setDistricts] = useState<{ id: string; name: string }[]>([])
    const [subdistricts, setSubdistricts] = useState<{ id: string; name: string }[]>([])

    const [formData, setFormData] = useState({
        name: "",
        branch_id: "",
        npsn: "",
        address: "",
        subdistrict_id: "",
        district_id: "",
        city_id: "",
        province_id: "",
        subdistrict: "",
        district: "",
        city: "",
        province: "",
        country: "Indonesia",
        latitude: "-6.2088",
        longitude: "106.8456",
        contact_name: "",
        contact_phone: "",
        email: "",
        total_students: 0,
        is_active: true,
    })

    const [mapCenter, setMapCenter] = useState({ lat: -6.2088, lng: 106.8456 })
    const [isGeocoding, setIsGeocoding] = useState(false)

    const updateSchoolWithId = updateSchool.bind(null, id)
    const [state, formAction] = useActionState(updateSchoolWithId, null)

    useEffect(() => {
        async function fetchData() {
            setIsLoading(true)
            try {
                const data = await getSchool(id)

                if (data.redirect) {
                    router.push(data.redirect)
                    return
                }

                if (data.error) {
                    // Handle error
                    console.error(data.error)
                    return
                }

                if (data.userRole) setUserRole(data.userRole)
                if (data.branches) setBranches(data.branches)
                if (data.provinces) setProvinces(data.provinces)
                if (data.cities) setCities(data.cities)
                if (data.districts) setDistricts(data.districts)
                if (data.subdistricts) setSubdistricts(data.subdistricts)

                if (data.school) {
                    setFormData({
                        name: data.school.name || "",
                        branch_id: data.school.branch_id || "",
                        npsn: data.school.npsn || "",
                        address: data.school.address || "",
                        subdistrict_id: data.school.subdistrict_id || "",
                        district_id: data.school.district_id || "",
                        subdistrict: data.school.subdistrict || "",
                        district: data.school.district || "",
                        city_id: data.school.city_id || "",
                        province_id: data.school.province_id || "",
                        city: data.school.city || "",
                        province: data.school.province || "",
                        country: data.school.country || "Indonesia",
                        latitude: data.school.latitude || "-6.2088",
                        longitude: data.school.longitude || "106.8456",
                        contact_name: data.school.contact_name || "",
                        contact_phone: data.school.contact_phone || "",
                        email: data.school.email || "",
                        total_students: data.school.total_students || 0,
                        is_active: data.school.is_active ?? true,
                    })

                    if (data.school.latitude && data.school.longitude) {
                        setMapCenter({
                            lat: parseFloat(data.school.latitude),
                            lng: parseFloat(data.school.longitude)
                        })
                    }
                }

            } catch (err) {
                console.error("Failed to fetch initial data", err)
            } finally {
                setIsLoading(false)
            }
        }

        fetchData()
    }, [id, router])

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

    // Get names
    const provinceName = provinces.find(p => p.id === formData.province_id)?.name || ""
    const cityName = cities.find(c => c.id === formData.city_id)?.name || ""
    const districtName = districts.find(d => d.id === formData.district_id)?.name || ""
    const subdistrictName = subdistricts.find(s => s.id === formData.subdistrict_id)?.name || ""

    // Auto-update map center based on location selection
    useEffect(() => {
        const fetchCoordinates = async () => {
            if (!formData.province && !formData.city) return
            setIsGeocoding(true)
            const queryParts = []
            if (subdistrictName) queryParts.push(subdistrictName)
            if (districtName) queryParts.push(districtName)
            if (cityName) queryParts.push(cityName)
            if (provinceName) queryParts.push(provinceName)

            // Fallback if names are in formData directly (some legacy forms might do this)
            if (!provinceName && formData.province) queryParts.push(formData.province)
            if (!cityName && formData.city) queryParts.push(formData.city)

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

        const timer = setTimeout(() => {
            if (!isLoading) fetchCoordinates()
        }, 1000)

        return () => clearTimeout(timer)
    }, [formData.province, formData.city, formData.district, formData.subdistrict, provinceName, cityName, districtName, subdistrictName])

    const handleDelete = async () => {
        setIsDeleting(true)
        const res = await deleteSchool(id)
        if (res?.error) {
            alert(res.error) // Simple fallback
            setIsDeleting(false)
        }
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
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Ubah Sekolah</h1>
                        <p className="text-muted-foreground">Perbarui informasi sekolah</p>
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
                            <AlertDialogTitle>Hapus Sekolah</AlertDialogTitle>
                            <AlertDialogDescription>
                                Apakah Anda yakin ingin menghapus Sekolah ini? Tindakan ini tidak dapat dibatalkan.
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
                {/* Hidden Inputs for Names */}
                <input type="hidden" name="province" value={provinceName} />
                <input type="hidden" name="city" value={cityName} />
                <input type="hidden" name="district" value={districtName} />
                <input type="hidden" name="subdistrict" value={subdistrictName} />

                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Basic Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Informasi Dasar</CardTitle>
                            <CardDescription>Perbarui detail sekolah</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                {userRole === "admin" && (
                                    <>
                                        <Label htmlFor="branch">SPPG (Branch)</Label>
                                        <Select
                                            value={formData.branch_id}
                                            onValueChange={(value) => setFormData({ ...formData, branch_id: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih SPPG" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {branches.map((b) => (
                                                    <SelectItem key={b.id} value={b.id}>
                                                        {b.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <input type="hidden" name="branch_id" value={formData.branch_id} />
                                    </>
                                )}
                                {userRole === "branch" && (
                                    <input type="hidden" name="branch_id" value={formData.branch_id} />
                                )}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nama Sekolah *</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="npsn">NPSN</Label>
                                <Input
                                    id="npsn"
                                    name="npsn"
                                    value={formData.npsn}
                                    onChange={(e) => setFormData({ ...formData, npsn: e.target.value })}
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
                                <Label htmlFor="contact_name">Nama Kontak</Label>
                                <Input
                                    id="contact_name"
                                    name="contact_name"
                                    value={formData.contact_name}
                                    onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact_phone">Telepon Kontak</Label>
                                <Input
                                    id="contact_phone"
                                    name="contact_phone"
                                    type="tel"
                                    value={formData.contact_phone}
                                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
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
                            <div className="grid gap-2">
                                <Label htmlFor="total_students">Total Siswa</Label>
                                <Input
                                    id="total_students"
                                    name="total_students"
                                    type="number"
                                    value={formData.total_students}
                                    onChange={(e) => setFormData({ ...formData, total_students: parseInt(e.target.value) || 0 })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Lokasi Peta</Label>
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
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="active">Status Aktif</Label>
                                    <p className="text-sm text-muted-foreground">Aktifkan sekolah ini untuk operasi</p>
                                </div>
                                <Switch
                                    id="active"
                                    checked={formData.is_active}
                                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                                />
                                <input type="hidden" name="is_active" value={String(formData.is_active)} />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {state?.error && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</div>}

                <div className="mt-6 flex items-center gap-4">
                    <SubmitButton />
                    <Link href={`/schools/${id}`}>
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
