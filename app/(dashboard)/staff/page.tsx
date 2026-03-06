"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { getStaff, getStaffStats, addStaff, removeStaff, updateStaff } from "./actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Trash2, Pencil, Loader2, UserPlus, Users, Search, Briefcase, Car } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { CreateUserDialog } from "../users/components/create-user-dialog"
import { Pagination } from "@/components/ui/pagination"

// Types
interface StaffMember {
    id: string // ID in the relationship table (not profile ID)
    role: string
    is_active: boolean
    created_at: string
    user: {
        id: string
        full_name: string | null
        email: string
        phone: string | null
    } | any
}

export default function StaffPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>
}) {
    const router = useRouter()
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const limit = 10

    const [staff, setStaff] = useState<StaffMember[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [stats, setStats] = useState({ total: 0, active: 0, managers: 0, drivers: 0 })
    const [currentUserRole, setCurrentUserRole] = useState<string | null>(null)
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const [entityType, setEntityType] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")

    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
    const [isSubmitLoading, setIsSubmitLoading] = useState(false)
    const { toast } = useToast()

    // Add Form State
    const [addEmail, setAddEmail] = useState("")
    const [addRole, setAddRole] = useState("staff")

    // Edit/Delete State
    const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null)
    const [deletingStaff, setDeletingStaff] = useState<StaffMember | null>(null)
    const [newRole, setNewRole] = useState("")
    const [newStatus, setNewStatus] = useState(true)

    // User creation state
    const [isCreateUserDialogOpen, setIsCreateUserDialogOpen] = useState(false)
    const [pendingStaffEmail, setPendingStaffEmail] = useState("")

    const fetchStaff = async () => {
        setLoading(true)
        const [result, statsResult] = await Promise.all([
            getStaff(page, limit),
            getStaffStats()
        ])
        if (result.error) {
            toast({
                title: "Error",
                description: result.error,
                variant: "destructive",
            })
        } else {
            setStaff(result.staff as StaffMember[])
            setCurrentUserRole(result.currentUserRole)
            setCurrentUserId(result.currentUserId ?? null)
            setEntityType((result as any).entityType ?? null)
            setTotalCount((result as any).count || 0)
            setStats(statsResult)
        }
        setLoading(false)
    }

    useEffect(() => {
        fetchStaff()
    }, [page])

    const filteredStaff = staff?.filter((member) => {
        const u = Array.isArray(member.user) ? member.user[0] : member.user
        if (!u) return false

        const searchLower = search.toLowerCase()
        if (!searchLower) return true

        return (
            u.full_name?.toLowerCase().includes(searchLower) ||
            u.email?.toLowerCase().includes(searchLower) ||
            u.phone?.toLowerCase().includes(searchLower)
        )
    })

    const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

    const handleAddStaff = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitLoading(true)

        // Create FormData manually to pass to server action
        const formData = new FormData()
        formData.append("email", addEmail)
        formData.append("role", addRole)

        const result = await addStaff(null, formData)

        if (result.error) {
            if (result.error === "USER_NOT_FOUND") {
                // Intercept the "not found" error, close current dialog and open the create user dialog
                setIsAddDialogOpen(false)
                setPendingStaffEmail(addEmail)
                setIsCreateUserDialogOpen(true)
            } else {
                toast({
                    title: "Gagal menambahkan karyawan",
                    description: result.message || result.error,
                    variant: "destructive",
                })
            }
        } else {
            toast({
                title: "Berhasil",
                description: "Karyawan berhasil ditambahkan",
            })
            setIsAddDialogOpen(false)
            setAddEmail("")
            setAddRole("staff")
            fetchStaff()
        }
        setIsSubmitLoading(false)
    }

    const handleCreateUserSuccess = async (createdUser: any) => {
        // Automatically attempt to add as staff since they were just created successfully
        setIsSubmitLoading(true)

        const formData = new FormData()
        formData.append("email", createdUser.email)
        formData.append("role", addRole)

        const result = await addStaff(null, formData)

        if (result.error) {
            toast({
                title: "Gagal menambahkan karyawan setelah registrasi",
                description: result.message || result.error,
                variant: "destructive",
            })
        } else {
            toast({
                title: "Berhasil",
                description: "Pengguna baru berhasil dibuat dan ditambahkan sebagai karyawan.",
            })
            setAddEmail("")
            setAddRole(entityType === "branch" ? "field_assistant" : "staff")
            fetchStaff()
        }
        setIsSubmitLoading(false)
    }


    const handleUpdateStaff = async () => {
        if (!editingStaff) return
        setIsSubmitLoading(true)
        const result = await updateStaff(editingStaff.id, newRole, newStatus)
        if (result.error) {
            toast({
                title: "Gagal mengubah role",
                description: result.error,
                variant: "destructive",
            })
        } else {
            toast({
                title: "Berhasil",
                description: "Data karyawan berhasil diperbarui",
            })
            setEditingStaff(null)
            fetchStaff()
        }
        setIsSubmitLoading(false)
    }

    const handleRemoveStaff = async () => {
        if (!deletingStaff) return
        setIsSubmitLoading(true)
        const result = await removeStaff(deletingStaff.id)
        if (result.error) {
            toast({
                title: "Gagal menghapus karyawan",
                description: result.error,
                variant: "destructive",
            })
        } else {
            toast({
                title: "Berhasil",
                description: "Karyawan berhasil dihapus",
            })
            setDeletingStaff(null)
            fetchStaff()
        }
        setIsSubmitLoading(false)
    }

    const isOwner = currentUserRole === "owner"

    const formatRole = (role: string) => {
        switch (role) {
            case "owner": return "Pemilik"
            case "manager": return "Manajer"
            case "staff": return "Staf"
            case "driver": return "Supir"
            case "field_assistant": return "Asisten Lapangan"
            case "preparation_coordinator": return "Koord. Persiapan"
            case "preparation": return "Persiapan"
            case "processing_coordinator": return "Koord. Pemrosesan"
            case "processing": return "Pemrosesan"
            case "packing_coordinator": return "Koord. Pengemasan"
            case "packing": return "Pengemasan"
            case "distribution_coordinator": return "Koord. Distribusi"
            case "distribution": return "Distribusi"
            case "washing_coordinator": return "Koord. Pencucian"
            case "washing": return "Pencucian"
            case "cleaning_service": return "Kebersihan"
            case "security": return "Keamanan"
            default: return role
        }
    }

    const renderRoleOptions = () => {
        if (entityType === "branch") {
            return (
                <>
                    <SelectItem value="owner">Pemilik</SelectItem>
                    <SelectItem value="field_assistant">Asisten Lapangan</SelectItem>
                    <SelectItem value="preparation_coordinator">Koordinator Persiapan</SelectItem>
                    <SelectItem value="preparation">Persiapan</SelectItem>
                    <SelectItem value="processing_coordinator">Koordinator Pemrosesan</SelectItem>
                    <SelectItem value="processing">Pemrosesan</SelectItem>
                    <SelectItem value="packing_coordinator">Koordinator Pengemasan</SelectItem>
                    <SelectItem value="packing">Pengemasan</SelectItem>
                    <SelectItem value="distribution_coordinator">Koordinator Distribusi</SelectItem>
                    <SelectItem value="distribution">Distribusi</SelectItem>
                    <SelectItem value="washing_coordinator">Koordinator Pencucian</SelectItem>
                    <SelectItem value="washing">Pencucian</SelectItem>
                    <SelectItem value="cleaning_service">Kebersihan</SelectItem>
                    <SelectItem value="security">Keamanan</SelectItem>
                </>
            )
        }
        return (
            <>
                <SelectItem value="driver">Supir</SelectItem>
                <SelectItem value="staff">Staf</SelectItem>
                <SelectItem value="manager">Manajer</SelectItem>
                <SelectItem value="owner">Pemilik</SelectItem>
            </>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Karyawan</h1>
                    <p className="text-muted-foreground">Kelola karyawan dan hak akses mereka.</p>
                </div>
                {isOwner && (
                    <Button onClick={() => {
                        setIsAddDialogOpen(true)
                        setAddRole(entityType === "branch" ? "field_assistant" : "staff")
                    }}>
                        <UserPlus className="mr-2 h-4 w-4" />
                        Tambah Karyawan
                    </Button>
                )}
            </div>

            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Karyawan</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Karyawan Aktif</CardTitle>
                        <Users className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.active}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Manajer</CardTitle>
                        <Briefcase className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.managers}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Supir</CardTitle>
                        <Car className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.drivers}</div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <CardTitle>Semua Karyawan</CardTitle>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cari karyawan..."
                                className="pl-8 w-[250px]"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>No. Telepon</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Bergabung Pada</TableHead>
                                    <TableHead>Status</TableHead>
                                    {isOwner && <TableHead>Aksi</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredStaff?.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={isOwner ? 7 : 6} className="text-center py-8 text-muted-foreground">
                                            {search ? "Pencarian tidak menemukan karyawan satupun." : "Belum ada karyawan yang terdaftar."}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredStaff?.map((member) => {
                                        const u = Array.isArray(member.user) ? member.user[0] : member.user
                                        return (
                                            <TableRow key={member.id}>
                                                <TableCell className="font-medium text-base">{u?.full_name || "-"}</TableCell>
                                                <TableCell>{u?.email}</TableCell>
                                                <TableCell>{u?.phone || "-"}</TableCell>
                                                <TableCell>
                                                    <Badge variant={member.role === "owner" ? "secondary" : "default"}>
                                                        {formatRole(member.role)}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>{new Date(member.created_at).toLocaleDateString("id-ID")}</TableCell>
                                                <TableCell>
                                                    <Badge variant={member.is_active ? "default" : "secondary"} className={member.is_active ? "bg-green-600 hover:bg-green-600" : ""}>
                                                        {member.is_active ? "Aktif" : "Tidak Aktif"}
                                                    </Badge>
                                                </TableCell>
                                                {isOwner && (
                                                    <TableCell className="flex gap-1">
                                                        {u?.id !== currentUserId && (
                                                            <>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="cursor-pointer"
                                                                    title="Edit"
                                                                    onClick={() => {
                                                                        setEditingStaff(member)
                                                                        setNewRole(member.role)
                                                                        setNewStatus(member.is_active)
                                                                    }}
                                                                >
                                                                    <Pencil className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="text-destructive hover:text-destructive cursor-pointer"
                                                                    title="Hapus"
                                                                    onClick={() => setDeletingStaff(member)}
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </>
                                                        )}
                                                    </TableCell>
                                                )}
                                            </TableRow>
                                        )
                                    })
                                )}
                            </TableBody>
                        </Table>
                    )}
                    {totalPages > 1 && (
                        <div className="mt-4">
                            <Pagination currentPage={page} totalPages={totalPages} baseUrl="/staff" />
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Add Staff Dialog */}
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tambah Karyawan Baru</DialogTitle>
                        <DialogDescription>
                            Masukkan email pengguna yang sudah terdaftar untuk ditambahkan sebagai karyawan.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddStaff} className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email Pengguna</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="nama@email.com"
                                value={addEmail}
                                onChange={(e) => setAddEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="role">Role</Label>
                            <Select value={addRole} onValueChange={setAddRole}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih role" />
                                </SelectTrigger>
                                <SelectContent>
                                    {renderRoleOptions()}
                                </SelectContent>
                            </Select>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={isSubmitLoading}>
                                {isSubmitLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Tambah
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Role Dialog */}
            <Dialog open={!!editingStaff} onOpenChange={(open) => !open && setEditingStaff(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Ubah Data Karyawan</DialogTitle>
                        <DialogDescription>
                            Ubah hak akses dan status untuk {editingStaff?.user?.[0]?.full_name || editingStaff?.user?.[0]?.email}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Role</Label>
                            <Select value={newRole} onValueChange={setNewRole}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {renderRoleOptions()}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label htmlFor="active">Status Aktif</Label>
                                <p className="text-sm text-muted-foreground">Aktifkan akses karyawan ini</p>
                            </div>
                            <Switch
                                id="active"
                                checked={newStatus}
                                onCheckedChange={setNewStatus}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditingStaff(null)}>
                            Batal
                        </Button>
                        <Button onClick={handleUpdateStaff} disabled={isSubmitLoading}>
                            {isSubmitLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Simpan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={!!deletingStaff} onOpenChange={(open) => !open && setDeletingStaff(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Karyawan?</DialogTitle>
                        <DialogDescription>
                            Apakah anda yakin ingin menghapus <strong>{deletingStaff?.user?.[0]?.full_name || deletingStaff?.user?.[0]?.email}</strong> dari daftar karyawan?
                            Tindakan ini tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeletingStaff(null)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={handleRemoveStaff} disabled={isSubmitLoading}>
                            {isSubmitLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Create New User Dialog interceptor */}
            <CreateUserDialog
                open={isCreateUserDialogOpen}
                onOpenChange={setIsCreateUserDialogOpen}
                onSuccess={handleCreateUserSuccess}
                defaultEmail={pendingStaffEmail}
                defaultRole={entityType || "organization"}
                hideRoleSelection={entityType === "branch"}
            />
        </div>
    )
}

