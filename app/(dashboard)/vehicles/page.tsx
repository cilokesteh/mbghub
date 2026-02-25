"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Truck, Plus, AlertTriangle, Settings, Calendar, Navigation, Trash2 } from "lucide-react"
import { getVehicles, createVehicle, updateVehicle, deleteVehicle } from "./actions"
import { Vehicle } from "@/lib/types/database"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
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

export default function VehiclesPage() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([])
    const [loading, setLoading] = useState(true)
    const [branchId, setBranchId] = useState<string | null>(null)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [saving, setSaving] = useState(false)
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)

    // Form states
    const [plateNumber, setPlateNumber] = useState("")
    const [serviceKm, setServiceKm] = useState<number | "">("")
    const [taxPrice, setTaxPrice] = useState<number | "">("")
    const [taxPayedAt, setTaxPayedAt] = useState("")

    useEffect(() => {
        async function fetchInitialData() {
            setLoading(true)
            try {
                const supabase = createClient()
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) return

                const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

                let bId = null;
                if (profile?.role === "branch" || profile?.role === "sppg" || profile?.role === "organization") {
                    const { data: branchUser } = await supabase
                        .from(profile.role === "organization" ? "organization_users" : "branch_users")
                        .select(profile.role === "organization" ? "organization_id" : "branch_id")
                        .eq("user_id", user.id)
                        .single()

                    bId = (branchUser as any)?.branch_id || (branchUser as any)?.organization_id;
                    if (profile.role === "organization") {
                        const { data: b } = await supabase.from('branches').select('id').eq('organization_id', bId).limit(1).single()
                        bId = b?.id
                    }
                }

                if (!bId && profile?.role === 'admin') {
                    const { data: b } = await supabase.from('branches').select('id').limit(1).single()
                    bId = b?.id
                }

                setBranchId(bId)

                if (bId) {
                    const data = await getVehicles(bId)
                    setVehicles(data)
                }
            } catch (error) {
                console.error("Error fetching vehicles:", error)
                toast.error("Gagal memuat data armada")
            } finally {
                setLoading(false)
            }
        }
        fetchInitialData()
    }, [])

    const handleOpenDialog = (vehicle?: Vehicle) => {
        if (vehicle) {
            setEditingVehicle(vehicle)
            setPlateNumber(vehicle.plate_number)
            setServiceKm(vehicle.service_km || "")
            setTaxPrice(vehicle.tax_price || "")
            setTaxPayedAt(vehicle.tax_payed_at ? new Date(vehicle.tax_payed_at).toISOString().split('T')[0] : "")
        } else {
            setEditingVehicle(null)
            setPlateNumber("")
            setServiceKm("")
            setTaxPrice("")
            setTaxPayedAt("")
        }
        setIsDialogOpen(true)
    }

    const handleSave = async () => {
        if (!plateNumber) return toast.error("Nomor polisi wajib diisi")
        if (!branchId) return toast.error("Branch ID tidak ditemukan")

        setSaving(true)
        try {
            if (editingVehicle) {
                await updateVehicle({
                    id: editingVehicle.id,
                    plate_number: plateNumber,
                    service_km: Number(serviceKm) || 0,
                    tax_price: Number(taxPrice) || 0,
                    tax_payed_at: taxPayedAt || undefined,
                })
                toast.success("Kendaraan berhasil diperbarui")
            } else {
                await createVehicle({
                    branch_id: branchId,
                    plate_number: plateNumber,
                    service_km: Number(serviceKm) || 0,
                    tax_price: Number(taxPrice) || 0,
                    tax_payed_at: taxPayedAt || undefined,
                })
                toast.success("Kendaraan berhasil ditambahkan")
            }

            const data = await getVehicles(branchId)
            setVehicles(data)
            setIsDialogOpen(false)
        } catch (error) {
            toast.error("Gagal menyimpan data kendaraan")
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (id: string) => {
        try {
            await deleteVehicle(id)
            toast.success("Kendaraan dihapus")
            if (branchId) {
                const data = await getVehicles(branchId)
                setVehicles(data)
            }
        } catch (error) {
            toast.error("Gagal menghapus kendaraan")
        }
    }

    // Checking if service is due or tax is soon
    const isServiceDue = (v: Vehicle) => {
        const threshold = 500 // Alert if within 500km
        return (v.last_km - v.last_service_km) >= (v.service_km - threshold) && v.service_km > 0
    }

    const isTaxDue = (v: Vehicle) => {
        if (!v.tax_payed_at) return false
        const payedAt = new Date(v.tax_payed_at)
        const nextTax = new Date(payedAt)
        nextTax.setFullYear(nextTax.getFullYear() + 1)

        const now = new Date()
        const timeDiff = nextTax.getTime() - now.getTime()
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24))

        return daysDiff <= 30 // Alert if <= 30 days
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Kendaraan Logistik</h1>
                    <p className="text-muted-foreground">Kelola armada pengiriman SPPG, info pajak tahunan dan histori servis kendaraan.</p>
                </div>
                <Button onClick={() => handleOpenDialog()}>
                    <Plus className="mr-2 h-4 w-4" /> Tambah Armada
                </Button>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingVehicle ? 'Edit Kendaraan' : 'Tambah Kendaraan Baru'}</DialogTitle>
                        <DialogDescription>
                            Masukkan informasi nomor kendaraan, siklus servis rutin (KM), dan beban pajak.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Nomor Polisi <span className="text-destructive">*</span></Label>
                            <Input placeholder="Contoh: B 1234 CD" value={plateNumber} onChange={e => setPlateNumber(e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Siklus Servis (KM)</Label>
                                <Input type="number" placeholder="Misal: 10000" value={serviceKm} onChange={e => setServiceKm(e.target.value ? Number(e.target.value) : "")} />
                            </div>
                            <div className="space-y-2">
                                <Label>Biaya Pajak (Rp)</Label>
                                <Input type="number" placeholder="0" value={taxPrice} onChange={e => setTaxPrice(e.target.value ? Number(e.target.value) : "")} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Tanggal Pajak Terakhir</Label>
                            <Input type="date" value={taxPayedAt} onChange={e => setTaxPayedAt(e.target.value)} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                        <Button onClick={handleSave} disabled={saving || !plateNumber}>
                            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Simpan Kendaraan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {vehicles.length === 0 ? (
                <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                        <Truck className="w-16 h-16 mb-4 opacity-50" />
                        <h2 className="text-xl font-medium text-foreground">Belum Ada Armada</h2>
                        <p className="mt-1">Tambahkan data truk pick up atau mobil pengangkut Anda.</p>
                        <Button variant="outline" className="mt-4" onClick={() => handleOpenDialog()}>Tambah Sekarang</Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {vehicles.map(vehicle => {
                        const needsService = isServiceDue(vehicle)
                        const needsTax = isTaxDue(vehicle)

                        return (
                            <Card key={vehicle.id} className="flex flex-col overflow-hidden relative group">
                                <div className="absolute top-0 right-0 p-6 pointer-events-none opacity-[0.03]">
                                    <Truck className="w-32 h-32" />
                                </div>
                                <CardHeader className="bg-muted/30 pb-4 border-b">
                                    <div className="flex justify-between items-start">
                                        <div className="flex flex-col">
                                            <CardTitle className="text-3xl font-bold tracking-wider">{vehicle.plate_number}</CardTitle>
                                            {(needsService || needsTax) ? (
                                                <Badge variant="destructive" className="mt-2 w-fit"><AlertTriangle className="w-3 h-3 mr-1" /> Perhatian Diperlukan</Badge>
                                            ) : (
                                                <Badge variant="outline" className="mt-2 w-fit bg-success/10 text-success border-success/20">Siap Beroperasi</Badge>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-4 space-y-4">
                                    <div className="grid grid-cols-2 gap-y-4 text-sm">
                                        <div>
                                            <div className="flex items-center text-muted-foreground mb-1">
                                                <Navigation className="w-3 h-3 mr-1" />
                                                KM Saat Ini
                                            </div>
                                            <p className="font-semibold">{vehicle.last_km.toLocaleString('id-ID')} km</p>
                                        </div>
                                        <div className={needsService ? "text-destructive" : ""}>
                                            <div className="flex items-center text-muted-foreground mb-1">
                                                <Settings className="w-3 h-3 mr-1" />
                                                Siklus Servis
                                            </div>
                                            <p className="font-semibold">{vehicle.service_km.toLocaleString('id-ID')} km</p>
                                            {needsService && <p className="text-xs">Segera Servis</p>}
                                        </div>
                                        <div className="col-span-2 border-t pt-3">
                                            <div className="flex items-center text-muted-foreground mb-1">
                                                <Calendar className="w-3 h-3 mr-1" />
                                                Pajak Tahunan
                                            </div>
                                            <div className="flex justify-between items-end">
                                                <div>
                                                    <p className="font-semibold">Rp {vehicle.tax_price.toLocaleString('id-ID')}</p>
                                                    <p className={`text-xs ${needsTax ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                                                        Bayar terakhir: {vehicle.tax_payed_at ? new Date(vehicle.tax_payed_at).toLocaleDateString('id-ID') : '-'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="bg-muted/10 border-t pt-4 flex gap-2 justify-end mt-auto">
                                    <Button variant="outline" size="sm" onClick={() => handleOpenDialog(vehicle)}>Edit Info</Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive" size="sm" className="px-2"><Trash2 className="w-4 h-4" /></Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Hapus Kendaraan?</AlertDialogTitle>
                                                <AlertDialogDescription>Informasi ini tidak akan bisa dikembalikan lagi.</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Batal</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDelete(vehicle.id)} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">Ya, Hapus</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </CardFooter>
                            </Card>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
