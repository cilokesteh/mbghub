"use client"

import type React from "react"

import { useState, useEffect, use } from "react"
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

export default function EditSchoolPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [error, setError] = useState<string | null>(null)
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
        country: "Indonesia",
        contact_name: "",
        contact_phone: "",
        email: "",
        total_students: 0,
        is_active: true,
    })

    const supabase = createClient()

    useEffect(() => {
        async function fetchData() {
            // Check ownership first
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
                if (profile) setUserRole(profile.role)

                if (profile?.role === "branch") {
                    const { data: branchUser } = await supabase
                        .from("branch_users")
                        .select("branch_id")
                        .eq("user_id", user.id)
                        .single()

                    // Need to fetch school branch_id early for check
                    const { data: checkSchool } = await supabase.from("schools").select("branch_id").eq("id", id).single()

                    if (checkSchool && checkSchool.branch_id !== branchUser?.branch_id) {
                        router.push("/schools")
                        return
                    }
                }
            }

            // Load branches and provinces first
            const [branchesRes, provRes] = await Promise.all([
                supabase.from("branches").select("id, name").eq("is_active", true).order("name"),
                supabase.from("provinces").select("id, name").order("name")
            ])

            if (branchesRes.data) setBranches(branchesRes.data)
            if (provRes.data) setProvinces(provRes.data)

            const { data } = await supabase.from("schools").select("*").eq("id", id).single()

            if (data) {
                setFormData({
                    name: data.name || "",
                    branch_id: data.branch_id || "",
                    npsn: data.npsn || "",
                    address: data.address || "",
                    subdistrict_id: data.subdistrict_id || "",
                    district_id: data.district_id || "",
                    city_id: data.city_id || "",
                    province_id: data.province_id || "",
                    country: data.country || "Indonesia",
                    contact_name: data.contact_name || "",
                    contact_phone: data.contact_phone || "",
                    email: data.email || "",
                    total_students: data.total_students || 0,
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
                .from("schools")
                .update({
                    name: formData.name,
                    branch_id: formData.branch_id || null,
                    npsn: formData.npsn,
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
                    contact_name: formData.contact_name,
                    contact_phone: formData.contact_phone,
                    email: formData.email,
                    total_students: formData.total_students,
                    is_active: formData.is_active,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", id)

            if (updateError) throw updateError

            router.push(`/schools/${id}`)
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal memperbarui Sekolah")
        } finally {
            setIsLoading(false)
        }
    }

    const handleDelete = async () => {
        setIsDeleting(true)
        const supabase = createClient()

        try {
            const { error: deleteError } = await supabase.from("schools").delete().eq("id", id)

            if (deleteError) throw deleteError

            router.push("/schools")
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal menghapus Sekolah")
            setIsDeleting(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href={`/schools/${id}`}>
                        <Button variant="ghost" size="icon">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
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

            <form onSubmit={handleSubmit}>
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Basic Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Informasi Dasar</CardTitle>
                            <CardDescription>Perbarui detail sekolah</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                {userRole !== "branch" && (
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
                                    </>
                                )}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nama Sekolah *</Label>
                                <Input
                                    id="name"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="npsn">NPSN</Label>
                                <Input
                                    id="npsn"
                                    value={formData.npsn}
                                    onChange={(e) => setFormData({ ...formData, npsn: e.target.value })}
                                />
                            </div>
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
                                    value={formData.contact_name}
                                    onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact_phone">Telepon Kontak</Label>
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
                            <div className="grid gap-2">
                                <Label htmlFor="total_students">Total Siswa</Label>
                                <Input
                                    id="total_students"
                                    type="number"
                                    value={formData.total_students}
                                    onChange={(e) => setFormData({ ...formData, total_students: parseInt(e.target.value) || 0 })}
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
                                    <p className="text-sm text-muted-foreground">Aktifkan sekolah ini untuk operasi</p>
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
