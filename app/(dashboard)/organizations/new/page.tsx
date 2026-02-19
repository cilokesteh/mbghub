"use client"

import { useState, useEffect, useActionState } from "react"
import { useFormStatus } from "react-dom"
import { useRouter } from "next/navigation" // In server actions we redirect, but we might keep this for Cancel button
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, MapPin } from "lucide-react"
import Link from "next/link"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getOrganizationInitialData, getLocations, createOrganization } from "./actions"
import dynamic from "next/dynamic"

const MapPicker = dynamic(() => import("@/components/ui/map-picker"), {
    ssr: false,
    loading: () => <div className="h-[300px] w-full bg-muted animate-pulse rounded-md" />
})

export default function NewOrganizationPage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(true)
    const [fetchError, setFetchError] = useState<string | null>(null)

    // Location Data States
    const [provinces, setProvinces] = useState<{ id: string; name: string }[]>([])
    const [cities, setCities] = useState<{ id: string; name: string }[]>([])
    const [districts, setDistricts] = useState<{ id: string; name: string }[]>([])
    const [subdistricts, setSubdistricts] = useState<{ id: string; name: string }[]>([])
    const [userRole, setUserRole] = useState<string | null>(null)

    const [mapCenter, setMapCenter] = useState({ lat: -6.2088, lng: 106.8456 })
    const [isGeocoding, setIsGeocoding] = useState(false)

    const [formData, setFormData] = useState({
        name: "",
        address: "",
        subdistrict_id: "",
        district_id: "",
        city_id: "",
        province_id: "",
        country: "Indonesia",
        contact_name: "",
        contact_phone: "",
        email: "",
        latitude: "-6.2088",
        longitude: "106.8456",
        is_active: true,
    })

    // const [userId, setUserId] = useState<string | null>(null) // handled in server action
    // const [userRole, setUserRole] = useState<string | null>(null) // handled in server action logic mostly, but good to have if we need UI logic

    const [state, formAction] = useActionState(createOrganization, null)

    useEffect(() => {
        async function init() {
            try {
                const data = await getOrganizationInitialData()
                if (data.provinces) setProvinces(data.provinces)
                if (data.userRole) setUserRole(data.userRole)
            } catch (err) {
                console.error(err)
                setFetchError("Gagal memuat data awal")
            } finally {
                setIsLoading(false)
            }
        }
        init()
    }, [])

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

        // Debounce to avoid too many requests if user changes quickly, though selects are usually slow enough.
        const timer = setTimeout(() => {
            fetchCoordinates()
        }, 1000)

        return () => clearTimeout(timer)
    }, [provinceName, cityName, districtName, subdistrictName])

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                {userRole !== "organization" && (
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                )}
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Tambah Yayasan Baru</h1>
                    <p className="text-muted-foreground">Daftarkan Yayasan baru ke dalam sistem</p>
                </div>
            </div>

            <form action={formAction}>
                {/* Hidden Inputs */}
                <input type="hidden" name="province" value={provinceName} />
                <input type="hidden" name="city" value={cityName} />
                <input type="hidden" name="district" value={districtName} />
                <input type="hidden" name="subdistrict" value={subdistrictName} />
                <input type="hidden" name="is_active" value={String(formData.is_active)} />

                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Basic Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Informasi Dasar</CardTitle>
                            <CardDescription>Masukkan detail Yayasan</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nama Yayasan *</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="misal: Yayasan Pendidikan Mulia"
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
                                    <Select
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

                    {/* Contact & Location */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Kontak & Lokasi</CardTitle>
                            <CardDescription>Detail kontak dan koordinat</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="contact_name">Nama Kontak</Label>
                                <Input
                                    id="contact_name"
                                    name="contact_name"
                                    value={formData.contact_name}
                                    onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                                    placeholder="Nama Penanggung Jawab"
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
                                    placeholder="+62-..."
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
                                    placeholder="yayasan@example.com"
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
                                    <p className="text-sm text-muted-foreground">Aktifkan Yayasan ini untuk operasi</p>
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

                {fetchError && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{fetchError}</div>}

                <div className="mt-6 flex items-center gap-4">
                    <SubmitButton />
                    {userRole !== "organization" && (
                        <Link href="/organizations">
                            <Button type="button" variant="outline">
                                Batal
                            </Button>
                        </Link>
                    )}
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
                "Buat Yayasan"
            )}
        </Button>
    )
}
