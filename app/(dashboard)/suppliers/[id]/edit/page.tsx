"use client"

import type React from "react"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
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

export default function EditSupplierPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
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
        notes: "",
        address: "",
        subdistrict_id: "",
        district_id: "",
        city_id: "",
        province_id: "",
        country: "Indonesia",
        latitude: "",
        longitude: "",
        delivery_radius_km: "50",
        is_active: true,
    })

    const supabase = createClient()

    useEffect(() => {
        async function fetchSupplier() {
            // Load provinces first
            const { data: provData } = await supabase.from("provinces").select("id, name").order("name")
            if (provData) setProvinces(provData)

            const { data } = await supabase.from("suppliers").select("*").eq("id", id).single()

            if (data) {
                // Parse coordinates from PostGIS POINT string if available
                // Format: SRID=4326;POINT(lng lat)
                let lat = ""
                let lng = ""
                if (data.coords) {
                    const match = data.coords.match(/POINT\(([^ ]+) ([^ ]+)\)/)
                    if (match) {
                        lng = match[1]
                        lat = match[2]
                    }
                }

                setFormData({
                    name: data.name || "",
                    contact_name: data.contact_name || "",
                    contact_phone: data.contact_phone || "",
                    email: data.email || "",
                    notes: data.notes || "",
                    address: data.address || "",
                    subdistrict_id: data.subdistrict_id || "",
                    district_id: data.district_id || "",
                    city_id: data.city_id || "",
                    province_id: data.province_id || "",
                    country: data.country || "Indonesia",
                    latitude: lat,
                    longitude: lng,
                    delivery_radius_km: data.delivery_radius_meters ? (data.delivery_radius_meters / 1000).toString() : "50",
                    is_active: data.is_active ?? true,
                })

                // Cascade Load
                if (data.province_id) {
                    const { data: cityData } = await supabase.from("cities").select("id, name").eq("province_id", data.province_id).order("name")
                    if (cityData) setCities(cityData)
                }

                if (data.city_id) {
                    const { data: distData } = await supabase.from("districts").select("id, name").eq("city_id", data.city_id).order("name")
                    if (distData) setDistricts(distData)
                }

                if (data.district_id) {
                    const { data: subData } = await supabase.from("subdistricts").select("id, name").eq("district_id", data.district_id).order("name")
                    if (subData) setSubdistricts(subData)
                }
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

        try {
            // Get names
            const provinceName = provinces.find(p => p.id === formData.province_id)?.name || ""
            const cityName = cities.find(c => c.id === formData.city_id)?.name || ""
            const districtName = districts.find(d => d.id === formData.district_id)?.name || ""
            const subdistrictName = subdistricts.find(s => s.id === formData.subdistrict_id)?.name || ""

            const { error: updateError } = await supabase
                .from("suppliers")
                .update({
                    name: formData.name,
                    contact_name: formData.contact_name,
                    contact_phone: formData.contact_phone,
                    email: formData.email,
                    notes: formData.notes,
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
                    delivery_radius_meters: Number.parseInt(formData.delivery_radius_km) * 1000,
                    is_active: formData.is_active,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", id)

            if (updateError) throw updateError

            router.push(`/suppliers/${id}`)
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal memperbarui pemasok")
        } finally {
            setIsLoading(false)
        }
    }

    const handleDelete = async () => {
        setIsDeleting(true)
        const supabase = createClient()

        try {
            const { error: deleteError } = await supabase.from("suppliers").delete().eq("id", id)

            if (deleteError) throw deleteError

            router.push("/suppliers")
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal menghapus pemasok")
            setIsDeleting(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href={`/suppliers/${id}`}>
                        <Button variant="ghost" size="icon">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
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
                                <Label htmlFor="name">Nama Pemasok *</Label>
                                <Input
                                    id="name"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact_name">Kontak Person</Label>
                                <Input
                                    id="contact_name"
                                    value={formData.contact_name}
                                    onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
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
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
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

                            {/* Removed latitude/longitude inputs */}
                            <div className="rounded-lg border border-border p-3 bg-muted/50">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <MapPin className="h-4 w-4" />
                                    <span>Koordinat lokasi tidak dapat diubah secara langsung</span>
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="delivery_radius">Radius Pengiriman (km)</Label>
                                <Input
                                    id="delivery_radius"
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
                                Menyimpan...
                            </>
                        ) : (
                            "Simpan Perubahan"
                        )}
                    </Button>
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
