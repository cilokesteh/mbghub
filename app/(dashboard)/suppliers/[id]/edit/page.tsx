"use client"

import { useState, useEffect, useActionState, use } from "react"
import { useFormStatus } from "react-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Loader2, MapPin, Trash2 } from "lucide-react"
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
import { getSupplier, updateSupplier, deleteSupplier, getLocations } from "./actions"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"

const MapPicker = dynamic(() => import("@/components/ui/map-picker"), {
    ssr: false,
    loading: () => <div className="h-[300px] w-full bg-muted animate-pulse rounded-md" />
})

export default function EditSupplierPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const router = useRouter()
    const { id } = use(params)
    const [isLoading, setIsLoading] = useState(true)
    const [isDeleting, setIsDeleting] = useState(false)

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
        notes: "",
        address: "",
        subdistrict_id: "",
        district_id: "",
        city_id: "",
        province_id: "",
        country: "Indonesia",
        country: "Indonesia",
        latitude: "-6.2088",
        longitude: "106.8456",
        delivery_radius_km: "50",
        is_active: true,
    })

    const [mapCenter, setMapCenter] = useState({ lat: -6.2088, lng: 106.8456 })
    const [isGeocoding, setIsGeocoding] = useState(false)

    const updateSupplierWithId = updateSupplier.bind(null, id)
    const [state, formAction] = useActionState(updateSupplierWithId, null)

    useEffect(() => {
        async function fetchSupplier() {
            setIsLoading(true)
            try {
                const data = await getSupplier(id)

                if (data.provinces) setProvinces(data.provinces)
                if (data.cities) setCities(data.cities)
                if (data.districts) setDistricts(data.districts)
                if (data.subdistricts) setSubdistricts(data.subdistricts)

                if (data.supplier) {
                    setFormData({
                        name: data.supplier.name || "",
                        contact_name: data.supplier.contact_name || "",
                        contact_phone: data.supplier.contact_phone || "",
                        email: data.supplier.email || "",
                        notes: data.supplier.notes || "",
                        address: data.supplier.address || "",
                        subdistrict_id: data.supplier.subdistrict_id || "",
                        district_id: data.supplier.district_id || "",
                        city_id: data.supplier.city_id || "",
                        province_id: data.supplier.province_id || "",
                        province_id: data.supplier.province_id || "",
                        country: data.supplier.country || "Indonesia",
                        latitude: data.supplier.latitude || "-6.2088",
                        longitude: data.supplier.longitude || "106.8456",
                        delivery_radius_km: data.supplier.delivery_radius_meters ? (data.supplier.delivery_radius_meters / 1000).toString() : "50",
                        is_active: data.supplier.is_active ?? true,
                    })

                    if (data.supplier.latitude && data.supplier.longitude) {
                        setMapCenter({
                            lat: parseFloat(data.supplier.latitude),
                            lng: parseFloat(data.supplier.longitude)
                        })
                    }
                }
            } catch (err) {
                console.error("Failed to fetch initial data", err)
            } finally {
                setIsLoading(false)
            }
        }

        fetchSupplier()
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

    // Auto-update map center based on location selection
    useEffect(() => {
        const fetchCoordinates = async () => {
            if (!formData.province_id && !formData.city_id) return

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

        const timer = setTimeout(() => {
            if (!isLoading) fetchCoordinates()
        }, 1000)

        return () => clearTimeout(timer)
    }, [formData.province_id, formData.city_id, formData.district_id, formData.subdistrict_id])

    const handleDelete = async () => {
        setIsDeleting(true)
        const res = await deleteSupplier(id)
        if (res?.error) {
            alert(res.error) // Simple fallback
            setIsDeleting(false)
        }
    }

    // Get names for hidden inputs.
    const provinceName = provinces.find(p => p.id === formData.province_id)?.name || ""
    const cityName = cities.find(c => c.id === formData.city_id)?.name || ""
    const districtName = districts.find(d => d.id === formData.district_id)?.name || ""
    const subdistrictName = subdistricts.find(s => s.id === formData.subdistrict_id)?.name || ""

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
                        <h1 className="text-2xl font-bold text-foreground">Ubah Pemasok</h1>
                        <p className="text-muted-foreground">Perbarui informasi pemasok</p>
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
                            <AlertDialogTitle>Hapus Pemasok</AlertDialogTitle>
                            <AlertDialogDescription>
                                Apakah Anda yakin ingin menghapus pemasok ini? Tindakan ini tidak dapat dibatalkan dan akan menghapus semua
                                data terkait.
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
                            <CardDescription>Detail perusahaan pemasok</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nama Pemasok *</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact_name">Kontak Person</Label>
                                <Input
                                    id="contact_name"
                                    name="contact_name"
                                    value={formData.contact_name}
                                    onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="contact_phone">Telepon</Label>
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
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="notes">Catatan</Label>
                                <Textarea
                                    id="notes"
                                    name="notes"
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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
                            <div className="grid gap-2">
                                <Label htmlFor="delivery_radius_km">Radius Pengiriman (km)</Label>
                                <Input
                                    id="delivery_radius_km"
                                    name="delivery_radius_km"
                                    type="number"
                                    value={formData.delivery_radius_km}
                                    onChange={(e) => setFormData({ ...formData, delivery_radius_km: e.target.value })}
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="active">Status Aktif</Label>
                                    <p className="text-sm text-muted-foreground">Aktifkan pemasok ini untuk operasi</p>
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
                    <Link href={`/suppliers/${id}`}>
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
