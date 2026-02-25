"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Loader2, Truck, MapPin, Navigation, Clock, User, CheckCircle2 } from "lucide-react"
import { getDeliveries, assignDelivery, updateDriverLocation } from "./actions"
import { BranchDeliveryStatus } from "@/lib/types/database"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

const STATUS_LABELS: Record<BranchDeliveryStatus, string> = {
    waiting: "Menunggu",
    departed: "Berangkat",
    on_route: "Dalam Perjalanan",
    arrived: "Tiba",
    confirmed: "Dikonfirmasi",
}

export default function DistributionDashboard() {
    const [deliveries, setDeliveries] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [branchId, setBranchId] = useState<string | null>(null)

    useEffect(() => {
        async function fetchDeliveries() {
            try {
                const supabase = createClient()
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) return

                const { data: profile } = await supabase
                    .from("profiles")
                    .select("role")
                    .eq("id", user.id)
                    .single()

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
                    const result = await getDeliveries(bId)
                    setDeliveries(result)
                }
            } catch (error) {
                console.error("Failed to fetch deliveries:", error)
                toast.error("Gagal memuat data pengiriman")
            } finally {
                setLoading(false)
            }
        }
        fetchDeliveries()
    }, [])

    const handleUpdateStatus = async (id: string, newStatus: BranchDeliveryStatus) => {
        try {
            await assignDelivery({ id, status: newStatus })
            toast.success(`Status pengiriman dperbarui menjadi ${STATUS_LABELS[newStatus]}`)
            if (branchId) {
                const result = await getDeliveries(branchId)
                setDeliveries(result)
            }
        } catch (error) {
            toast.error("Gagal memperbarui status")
        }
    }

    // Simulate updating driver location
    const handleSimulateGPS = async (deliveryId: string) => {
        try {
            // Generates a random slight coordinate offset near Jakarta
            const lat = -6.2088 + (Math.random() * 0.05 - 0.025);
            const lng = 106.8456 + (Math.random() * 0.05 - 0.025);
            await updateDriverLocation({ deliveryId, lat, lng })
            toast.success("Lokasi GPS berhasil diupdate")
        } catch (error: any) {
            toast.error(error.message || "Gagal update lokasi")
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    const activeDeliveries = deliveries.filter(d => d.status !== 'confirmed')
    const completedDeliveries = deliveries.filter(d => d.status === 'confirmed')

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Dashboard Distribusi</h1>
                    <p className="text-muted-foreground">Pantau pengiriman ke sekolah dan status armada.</p>
                </div>
            </div>

            {activeDeliveries.length === 0 ? (
                <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                        <Truck className="w-16 h-16 mb-4 opacity-50" />
                        <h2 className="text-xl font-medium text-foreground">Tidak Ada Pengiriman Aktif</h2>
                        <p className="mt-1">Semua pengiriman sudah selesai atau belum ada menu dengan status Delivery.</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {activeDeliveries.map(delivery => (
                        <Card key={delivery.id} className="flex flex-col overflow-hidden">
                            <div className="bg-muted p-4 border-b flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 bg-primary/10 rounded-full">
                                        <Truck className="w-5 h-5 text-primary" />
                                    </div>
                                    <span className="font-semibold">{delivery.school?.name}</span>
                                </div>
                                <Badge variant={delivery.status === 'waiting' ? 'secondary' : 'default'} className="uppercase">
                                    {STATUS_LABELS[delivery.status as BranchDeliveryStatus]}
                                </Badge>
                            </div>
                            <CardContent className="p-4 flex-1 space-y-4">
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <p className="text-muted-foreground mb-1">Total Porsi</p>
                                        <p className="font-medium text-base">{delivery.pax} PAX</p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground mb-1">Kendaraan</p>
                                        <p className="font-medium">{delivery.vehicle?.plate_number || 'Belum Diatur'}</p>
                                    </div>
                                    <div className="col-span-2">
                                        <p className="text-muted-foreground mb-1 flex items-center"><User className="w-3 h-3 mr-1" /> Pengemudi</p>
                                        <p className="font-medium">{delivery.driver?.full_name || 'Menunggu Penugasan'}</p>
                                    </div>
                                    <div className="col-span-2">
                                        <p className="text-muted-foreground mb-1 flex items-center"><MapPin className="w-3 h-3 mr-1" /> Alamat Tujuan</p>
                                        <p className="text-muted-foreground line-clamp-2">{delivery.school?.address || 'Alamat tidak tersedia'}</p>
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="p-4 bg-muted/30 border-t flex flex-wrap gap-2 justify-end">
                                {delivery.status === 'waiting' && <Button size="sm" onClick={() => handleUpdateStatus(delivery.id, 'departed')}><Navigation className="w-4 h-4 mr-1" /> Mulai Berangkat</Button>}
                                {delivery.status === 'departed' && <Button size="sm" onClick={() => handleUpdateStatus(delivery.id, 'on_route')}><Truck className="w-4 h-4 mr-1" /> Update: Sedang Jalan</Button>}
                                {delivery.status === 'on_route' && <Button size="sm" onClick={() => handleUpdateStatus(delivery.id, 'arrived')}><MapPin className="w-4 h-4 mr-1" /> Tiba di Lokasi</Button>}

                                {/* GPS Simulator Button */}
                                {['departed', 'on_route'].includes(delivery.status) && (
                                    <Button size="sm" variant="outline" onClick={() => handleSimulateGPS(delivery.id)} title="Simulasikan Driver mengirim GPS ping">
                                        Ping GPS
                                    </Button>
                                )}
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}

            {completedDeliveries.length > 0 && (
                <div className="mt-8">
                    <h2 className="text-xl font-bold mb-4 flex items-center"><CheckCircle2 className="w-5 h-5 mr-2 text-success" /> Pengiriman Selesai</h2>
                    <Card>
                        <div className="divide-y max-h-[400px] overflow-auto">
                            {completedDeliveries.map(delivery => (
                                <div key={delivery.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-muted/50 transition-colors">
                                    <div>
                                        <p className="font-medium">{delivery.school?.name}</p>
                                        <p className="text-sm text-muted-foreground">Selesai pada: {new Date(delivery.arrival_time || delivery.updated_at).toLocaleString('id-ID')}</p>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="text-sm">
                                            <span className="text-muted-foreground">PAX:</span> {delivery.pax}
                                        </div>
                                        <div className="text-sm">
                                            <span className="text-muted-foreground">Pengemudi:</span> {delivery.driver?.full_name || '-'}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            )}
        </div>
    )
}
