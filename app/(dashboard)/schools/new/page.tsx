"use client"

import type React from "react"

import { useState, useEffect } from "react"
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

export default function NewSchoolPage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [branches, setBranches] = useState<{ id: string; name: string }[]>([])
    const [formData, setFormData] = useState({
        name: "",
        branch_id: "",
        npsn: "",
        address: "",
        city: "",
        province: "",
        country: "Indonesia",
        contact_name: "",
        contact_phone: "",
        email: "",
        latitude: "",
        longitude: "",
        total_students: 0,
        is_active: true,
    })

    useEffect(() => {
        async function fetchBranches() {
            const supabase = createClient()
            const { data } = await supabase.from("branches").select("id, name").eq("is_active", true).order("name")
            if (data) {
                setBranches(data)
            }
        }
        fetchBranches()
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)

        const supabase = createClient()

        // Validate coordinates
        const lat = Number.parseFloat(formData.latitude)
        const lng = Number.parseFloat(formData.longitude)

        if (isNaN(lat) || isNaN(lng)) {
            setError("Harap masukkan koordinat yang valid")
            setIsLoading(false)
            return
        }

        try {
            const { error: insertError } = await supabase.from("schools").insert({
                name: formData.name,
                branch_id: formData.branch_id || null, // Allow null if not selected, though optimally should be required? User requirement says "each of branch can have multiple schools", implies belonging to branch. I'll make it optional but recommended.
                npsn: formData.npsn,
                address: formData.address,
                city: formData.city,
                province: formData.province,
                country: formData.country,
                contact_name: formData.contact_name,
                contact_phone: formData.contact_phone,
                email: formData.email,
                total_students: formData.total_students,
                coords: `SRID=4326;POINT(${lng} ${lat})`,
                is_active: formData.is_active,
            })

            if (insertError) throw insertError

            router.push("/schools")
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal membuat Sekolah")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/schools">
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Tambah Sekolah Baru</h1>
                    <p className="text-muted-foreground">Daftarkan Sekolah baru ke dalam sistem</p>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Basic Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Informasi Dasar</CardTitle>
                            <CardDescription>Masukkan detail Sekolah</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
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
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nama Sekolah *</Label>
                                <Input
                                    id="name"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="misal: SD Negeri 1"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="npsn">NPSN</Label>
                                <Input
                                    id="npsn"
                                    value={formData.npsn}
                                    onChange={(e) => setFormData({ ...formData, npsn: e.target.value })}
                                    placeholder="Nomor Pokok Sekolah Nasional"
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
                                    <Label htmlFor="city">Kota *</Label>
                                    <Input
                                        id="city"
                                        required
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                        placeholder="misal: Jakarta"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="province">Provinsi *</Label>
                                    <Input
                                        id="province"
                                        required
                                        value={formData.province}
                                        onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                                        placeholder="misal: DKI Jakarta"
                                    />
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
                            <CardTitle>Kontak & Data Tambahan</CardTitle>
                            <CardDescription>Detail kontak dan statistik</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="contact_name">Nama Kontak</Label>
                                <Input
                                    id="contact_name"
                                    value={formData.contact_name}
                                    onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                                    placeholder="Kepala Sekolah / Admin"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact_phone">Telepon</Label>
                                <Input
                                    id="contact_phone"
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
                                    <p className="text-sm text-muted-foreground">Aktifkan Sekolah ini</p>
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
                            "Buat Sekolah"
                        )}
                    </Button>
                    <Link href="/schools">
                        <Button type="button" variant="outline">
                            Batal
                        </Button>
                    </Link>
                </div>
            </form>
        </div>
    )
}
