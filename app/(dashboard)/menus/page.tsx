"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Loader2, ChefHat, Package, CheckCircle2, Play, Users, Calendar, Plus } from "lucide-react"
import { getMenus, changeMenuStatus, type MenuWithItems } from "./actions"
import { MenuStatus } from "@/lib/types/database"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import Link from "next/link"

const STATUS_PROGRESS: Record<MenuStatus, number> = {
    draft: 0,
    open: 10,
    preparing: 30,
    cooking: 50,
    packing: 70,
    delivering: 90,
    received: 95,
    completed: 100,
}

const STATUS_LABELS: Record<MenuStatus, string> = {
    draft: "Draft",
    open: "Terbuka",
    preparing: "Persiapan",
    cooking: "Memasak",
    packing: "Pengemasan",
    delivering: "Pengiriman",
    received: "Diterima",
    completed: "Selesai",
}

export default function ProductionDashboard() {
    const [menus, setMenus] = useState<MenuWithItems[]>([])
    const [loading, setLoading] = useState(true)
    const [branchId, setBranchId] = useState<string | null>(null)
    const [userRole, setUserRole] = useState<string | null>(null)

    useEffect(() => {
        async function fetchUserRoleAndMenus() {
            try {
                const supabase = createClient()
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) return

                const { data: profile } = await supabase
                    .from("profiles")
                    .select("role")
                    .eq("id", user.id)
                    .single()

                setUserRole(profile?.role || null)

                let bId = null;
                if (profile?.role === "branch" || profile?.role === "sppg" || profile?.role === "organization") {
                    const { data: branchUser } = await supabase
                        .from(profile.role === "organization" ? "organization_users" : "branch_users")
                        .select(profile.role === "organization" ? "organization_id" : "branch_id")
                        .eq("user_id", user.id)
                        .single()

                    bId = (branchUser as any)?.branch_id || (branchUser as any)?.organization_id;  // Approximation for demo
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
                    const result = await getMenus(bId)
                    setMenus(result.menus)
                }
            } catch (error) {
                console.error("Failed to fetch menus:", error)
                toast.error("Gagal memuat data menu")
            } finally {
                setLoading(false)
            }
        }

        fetchUserRoleAndMenus()
    }, [])

    const handleStatusChange = async (menuId: string, currentStatus: MenuStatus, newStatus: MenuStatus) => {
        try {
            setMenus(menus.map(m => m.id === menuId ? { ...m, status: newStatus } : m)) // Optimistic UI
            await changeMenuStatus(menuId, currentStatus, newStatus)
            toast.success(`Status berhasil diubah ke ${STATUS_LABELS[newStatus]}`)
        } catch (error: any) {
            toast.error(error.message || "Gagal mengubah status")
            // Fetch again to revert on error
            if (branchId) {
                const result = await getMenus(branchId)
                setMenus(result.menus)
            }
        }
    }

    const getNextStatusAction = (status: MenuStatus, id: string) => {
        if (status === "open") return <Button onClick={() => handleStatusChange(id, status, "preparing")}><ChefHat className="mr-2 h-4 w-4" /> Mulai Persiapan</Button>
        if (status === "preparing") return <Button onClick={() => handleStatusChange(id, status, "cooking")}><Play className="mr-2 h-4 w-4" /> Mulai Memasak</Button>
        if (status === "cooking") return <Button onClick={() => handleStatusChange(id, status, "packing")}><Package className="mr-2 h-4 w-4" /> Mulai Pengemasan</Button>
        if (status === "packing") return <Button onClick={() => handleStatusChange(id, status, "delivering")}><CheckCircle2 className="mr-2 h-4 w-4" /> Siap Dikirim</Button>
        return null
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    const todayMenu = menus.find(m => {
        const d = new Date(m.menu_date)
        const t = new Date()
        return d.getDate() === t.getDate() && d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear()
    })

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Dashboard Produksi (SPPG)</h1>
                    <p className="text-muted-foreground">Kelola jadwal menu dan pantau status produksi harian.</p>
                </div>
                <Button asChild>
                    <Link href="/menus/new">
                        <Plus className="mr-2 h-4 w-4" /> Tambah Jadwal Menu
                    </Link>
                </Button>
            </div>

            {todayMenu ? (
                <Card className="border-primary/50 overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-6 leading-none pointer-events-none opacity-5">
                        <ChefHat className="w-48 h-48" />
                    </div>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle className="text-2xl">Menu Hari Ini ({new Date(todayMenu.menu_date).toLocaleDateString('id-ID')})</CardTitle>
                                <CardDescription className="mt-2 text-lg">Porsi Total: <span className="font-bold text-foreground">{todayMenu.total_pax} PAX</span></CardDescription>
                            </div>
                            <Badge className="text-sm px-3 py-1" variant={todayMenu.status === 'completed' ? 'default' : 'secondary'}>
                                {STATUS_LABELS[todayMenu.status]} ({STATUS_PROGRESS[todayMenu.status]}%)
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="w-full bg-secondary h-3 rounded-full overflow-hidden mb-6">
                            <div className="bg-primary h-full transition-all duration-500" style={{ width: `${STATUS_PROGRESS[todayMenu.status]}%` }} />
                        </div>
                        <div>
                            <h3 className="font-medium mb-3">Item Menu:</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {todayMenu.items.map(item => (
                                    <div key={item.id} className="bg-muted p-3 rounded-lg border flex flex-col">
                                        <span className="font-semibold">{item.recipe?.name || item.product?.name}</span>
                                        <span className="text-sm text-muted-foreground mt-1">Estimasi Porsi: {item.planned_quantity}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="bg-muted/50 border-t justify-end py-4">
                        {getNextStatusAction(todayMenu.status, todayMenu.id)}
                        {todayMenu.status === "draft" && (
                            <Button onClick={() => handleStatusChange(todayMenu.id, todayMenu.status, "open")} variant="default">
                                Buka Menu (Terkunci)
                            </Button>
                        )}
                    </CardFooter>
                </Card>
            ) : (
                <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                        <Calendar className="w-16 h-16 mb-4 opacity-50" />
                        <h2 className="text-xl font-medium text-foreground">Tidak Ada Menu Hari Ini</h2>
                        <p className="mt-1">Belum ada menu yang dijadwalkan untuk diproduksi hari ini.</p>
                    </CardContent>
                </Card>
            )}

            <div>
                <h2 className="text-xl font-bold mb-4">Mendatang & Selesai Secara Terbaru</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {menus.filter(m => m.id !== todayMenu?.id).slice(0, 6).map((menu) => (
                        <Card key={menu.id}>
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                    <CardTitle className="text-base">{new Date(menu.menu_date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}</CardTitle>
                                    <Badge variant="outline">{STATUS_LABELS[menu.status]}</Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="text-sm text-muted-foreground pb-4">
                                <div className="flex items-center mb-2"><Users className="w-4 h-4 mr-2" /> {menu.total_pax} PAX</div>
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {menu.items.slice(0, 3).map(i => <Badge key={i.id} variant="secondary" className="text-xs font-normal">{i.recipe?.name || i.product?.name}</Badge>)}
                                    {menu.items.length > 3 && <span className="text-xs px-1">+{menu.items.length - 3} lagi</span>}
                                </div>
                            </CardContent>
                            {(menu.status === "draft" || menu.status === "open") && (
                                <CardFooter className="pt-0 flex justify-end">
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={`/menus/${menu.id}/edit`}>Edit Jadwal</Link>
                                    </Button>
                                </CardFooter>
                            )}
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    )
}
