"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Loader2, Star, CheckCircle, AlertTriangle, MessageSquare, ClipboardList } from "lucide-react"
import { getSchoolDeliveryHistory, createDeliveryConfirmation } from "./actions"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export default function SchoolConfirmationDashboard() {
    const [deliveries, setDeliveries] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [schoolId, setSchoolId] = useState<string | null>(null)

    // Confirmation Form State
    const [confirmingId, setConfirmingId] = useState<string | null>(null)
    const [receivedPax, setReceivedPax] = useState<number>(0)
    const [foodCondition, setFoodCondition] = useState(5)
    const [foodVariety, setFoodVariety] = useState(5)
    const [taste, setTaste] = useState(5)
    const [notes, setNotes] = useState("")
    // Simplified spoiled items array
    const [spoiledNote, setSpoiledNote] = useState("")

    useEffect(() => {
        async function fetchHistory() {
            try {
                const supabase = createClient()
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) return

                const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

                let sId = null;
                if (profile?.role === "school") {
                    const { data: schoolUser } = await supabase.from("school_users").select("school_id").eq("user_id", user.id).single()
                    sId = schoolUser?.school_id
                }

                if (!sId && profile?.role === 'admin') {
                    const { data: s } = await supabase.from('schools').select('id').limit(1).single()
                    sId = s?.id
                }

                setSchoolId(sId)

                if (sId) {
                    const result = await getSchoolDeliveryHistory(sId)
                    if (result) setDeliveries(result)
                }
            } catch (error) {
                toast.error("Gagal memuat riwayat pengiriman")
            } finally {
                setLoading(false)
            }
        }

        fetchHistory()
    }, [])

    const handleStartConfirm = (delivery: any) => {
        setConfirmingId(delivery.id)
        setReceivedPax(delivery.pax)
        setFoodCondition(5)
        setFoodVariety(5)
        setTaste(5)
        setNotes("")
        setSpoiledNote("")
    }

    const handleSubmitConfirm = async () => {
        if (!confirmingId) return

        try {
            // We will pass the spoiledNote as a general note if menu_item logic is complex on UI
            // For strictly following the DB schema, we'd need a multi-select of items.
            // For simplicity, we just use the global notes.
            await createDeliveryConfirmation({
                deliveryId: confirmingId,
                receivedPax,
                foodConditionRating: foodCondition,
                foodVarietyRating: foodVariety,
                tasteRating: taste,
                notes: notes + (spoiledNote ? `\nSpoiled Items Report: ${spoiledNote}` : '')
            })

            toast.success("Berhasil mengkonfirmasi penerimaan!")
            setConfirmingId(null)

            if (schoolId) {
                const result = await getSchoolDeliveryHistory(schoolId)
                if (result) setDeliveries(result)
            }
        } catch (e: any) {
            toast.error(e.message || "Gagal mengkonfirmasi")
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    const pendingConfirm = deliveries.filter(d => ['arrived', 'departed', 'on_route'].includes(d.status))
    const history = deliveries.filter(d => d.status === 'confirmed')

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-foreground">Konfirmasi Sekolah</h1>
                <p className="text-muted-foreground">Konfirmasi penerimaan makanan dan berikan penilaian kualitas.</p>
            </div>

            {pendingConfirm.length > 0 && (
                <div>
                    <h2 className="text-xl font-bold mb-4 flex items-center text-warning"><AlertTriangle className="mr-2" /> Menunggu Konfirmasi Anda</h2>
                    <div className="grid gap-6 md:grid-cols-2">
                        {pendingConfirm.map(delivery => (
                            <Card key={delivery.id} className={confirmingId === delivery.id ? "ring-2 ring-primary" : "border-warning/50"}>
                                <CardHeader className="pb-3 border-b bg-muted/30">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <CardTitle className="text-lg">Pengiriman Tanggal {new Date(delivery.menu?.menu_date).toLocaleDateString('id-ID')}</CardTitle>
                                            <CardDescription className="font-medium text-foreground mt-1">Estimasi Porsi: {delivery.pax} PAX</CardDescription>
                                        </div>
                                        <Badge variant={delivery.status === 'arrived' ? 'default' : 'secondary'}>{delivery.status.toUpperCase()}</Badge>
                                    </div>
                                </CardHeader>

                                {confirmingId === delivery.id ? (
                                    <CardContent className="pt-4 space-y-4">
                                        <div className="space-y-2">
                                            <Label>Porsi Diterima Secara Fisik</Label>
                                            <Input type="number" value={receivedPax} onChange={e => setReceivedPax(parseInt(e.target.value) || 0)} className="font-bold text-xl" />
                                            {receivedPax < delivery.pax && <p className="text-sm text-destructive">Peringatan: Jumlah diterima kurang dari pesanan ({delivery.pax})</p>}
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                            <div className="space-y-2">
                                                <Label className="flex items-center"><Star className="w-4 h-4 mr-1 text-chart-5" /> Kondisi Makanan</Label>
                                                <Input type="number" min="1" max="5" value={foodCondition} onChange={e => setFoodCondition(parseInt(e.target.value) || 5)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="flex items-center"><Star className="w-4 h-4 mr-1 text-chart-5" /> Variasi Menu</Label>
                                                <Input type="number" min="1" max="5" value={foodVariety} onChange={e => setFoodVariety(parseInt(e.target.value) || 5)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="flex items-center"><Star className="w-4 h-4 mr-1 text-chart-5" /> Rasa (Taste)</Label>
                                                <Input type="number" min="1" max="5" value={taste} onChange={e => setTaste(parseInt(e.target.value) || 5)} />
                                            </div>
                                        </div>

                                        <div className="space-y-2 pt-2">
                                            <Label className="flex items-center text-destructive"><AlertTriangle className="w-4 h-4 mr-1" /> Laporan Makanan Rusak Basi (Opsional)</Label>
                                            <Textarea placeholder="Contoh: Sayur basi, susu basi..." value={spoiledNote} onChange={e => setSpoiledNote(e.target.value)} />
                                        </div>

                                        <div className="space-y-2 pt-2">
                                            <Label className="flex items-center"><MessageSquare className="w-4 h-4 mr-1" /> Catatan Tambahan (Opsional)</Label>
                                            <Textarea placeholder="Kesan umum atau keluhan lain" value={notes} onChange={e => setNotes(e.target.value)} />
                                        </div>
                                    </CardContent>
                                ) : (
                                    <CardContent className="py-8 text-center text-muted-foreground flex flex-col items-center">
                                        <ClipboardList className="w-12 h-12 mb-3 opacity-50" />
                                        <p>Mohon periksa makanan secara kualitatif dan kuantitatif sebelum konfirmasi.</p>
                                    </CardContent>
                                )}

                                <CardFooter className="pt-4 pb-4 bg-muted/10 border-t justify-end gap-2">
                                    {confirmingId === delivery.id ? (
                                        <>
                                            <Button variant="ghost" onClick={() => setConfirmingId(null)}>Batal</Button>
                                            <Button onClick={handleSubmitConfirm} className="bg-success text-success-foreground hover:bg-success/90">Kirim Konfirmasi</Button>
                                        </>
                                    ) : (
                                        <Button onClick={() => handleStartConfirm(delivery)} disabled={delivery.status !== 'arrived'} variant={delivery.status === 'arrived' ? 'default' : 'secondary'}>
                                            {delivery.status === 'arrived' ? 'Mulai Konfirmasi' : 'Tunggu Armada Tiba'}
                                        </Button>
                                    )}
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                </div>
            )}

            <div>
                <h2 className="text-xl font-bold mb-4 flex items-center mt-8"><CheckCircle className="mr-2 text-success" /> Riwayat Penerimaan</h2>
                {history.length === 0 ? (
                    <Card className="border-dashed"><CardContent className="py-8 text-center text-muted-foreground">Belum ada riwayat penerimaan.</CardContent></Card>
                ) : (
                    <div className="space-y-4">
                        {history.map(delivery => (
                            <Card key={delivery.id} className="overflow-hidden">
                                <div className="bg-muted p-4 flex flex-col md:flex-row justify-between items-start md:items-center">
                                    <div>
                                        <p className="font-semibold text-lg">Tanggal: {new Date(delivery.menu?.menu_date).toLocaleDateString('id-ID')}</p>
                                        <p className="text-sm text-muted-foreground">Tiba: {new Date(delivery.arrival_time).toLocaleString('id-ID')}</p>
                                    </div>
                                    <div className="mt-2 md:mt-0 text-right">
                                        <p className="font-bold text-lg text-success">{delivery.confirmation?.[0]?.received_pax} PAX Diterima</p>
                                        <p className="text-xs text-muted-foreground">Dari total {delivery.pax} dipesan</p>
                                    </div>
                                </div>
                                <CardContent className="p-4 grid grid-cols-3 gap-4 border-t bg-card">
                                    <div className="text-center">
                                        <p className="text-xs text-muted-foreground">Rasa</p>
                                        <div className="flex justify-center items-center font-bold text-lg"><Star className="w-4 h-4 mr-1 text-chart-5 fill-chart-5" /> {delivery.confirmation?.[0]?.taste_rating || '-'}</div>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs text-muted-foreground">Kondisi</p>
                                        <div className="flex justify-center items-center font-bold text-lg"><Star className="w-4 h-4 mr-1 text-chart-5 fill-chart-5" /> {delivery.confirmation?.[0]?.food_condition_rating || '-'}</div>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs text-muted-foreground">Variasi</p>
                                        <div className="flex justify-center items-center font-bold text-lg"><Star className="w-4 h-4 mr-1 text-chart-5 fill-chart-5" /> {delivery.confirmation?.[0]?.food_variety_rating || '-'}</div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
