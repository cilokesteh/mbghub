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
        total_students: 0,
        is_active: true,
    })

    useEffect(() => {
        async function fetchData() {
            const supabase = createClient()

            const [schoolRes, branchesRes] = await Promise.all([
                supabase.from("schools").select("*").eq("id", id).single(),
                supabase.from("branches").select("id, name").eq("is_active", true).order("name")
            ])

            if (branchesRes.data) {
                setBranches(branchesRes.data)
            }

            const data = schoolRes.data
            if (data) {
                setFormData({
                    name: data.name || "",
                    branch_id: data.branch_id || "",
                    npsn: data.npsn || "",
                    address: data.address || "",
                    city: data.city || "",
                    province: data.province || "",
                    country: data.country || "Indonesia",
                    contact_name: data.contact_name || "",
                    contact_phone: data.contact_phone || "",
                    email: data.email || "",
                    total_students: data.total_students || 0,
                    is_active: data.is_active ?? true,
                })
            }
        }

        fetchData()
    }, [id])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)

        const supabase = createClient()

        try {
            const { error: updateError } = await supabase
                .from("schools")
                .update({
                    name: formData.name,
                    branch_id: formData.branch_id || null,
                    npsn: formData.npsn,
                    address: formData.address,
                    city: formData.city,
                    province: formData.province,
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
                                    <Label htmlFor="city">Kota *</Label>
                                    <Input
                                        id="city"
                                        required
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="province">Provinsi *</Label>
                                    <Input
                                        id="province"
                                        required
                                        value={formData.province}
                                        onChange={(e) => setFormData({ ...formData, province: e.target.value })}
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
