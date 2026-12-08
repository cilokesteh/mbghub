"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Search, Trash2, Users, Shield, Building2, Truck, School, NotebookPen, Landmark, Loader2, Edit, UserPlus, Link as LinkIcon, UserCheck, AlertCircle, FileText, CreditCard } from "lucide-react"
import { getUsers, getUserStats, updateUser, deleteUser, getLinkableEntities, linkUserToEntity, setUserPlan } from "./actions"
import { Switch } from "@/components/ui/switch"
import { Pagination } from "@/components/ui/pagination"
import { CreateUserDialog } from "./components/create-user-dialog"
import { PlanBadge } from "./components/plan-badge"

interface User {
  id: string
  email: string
  full_name: string | null
  role: string
  phone: string | null
  avatar_url: string | null
  is_active: boolean
  is_linked: boolean
  created_at: string
  plan?: string | null
  trial_ends_at?: string | null
}

const roles = [
  { value: "admin", label: "Administrator", icon: Shield },
  { value: "organization", label: "Yayasan", icon: Landmark },
  { value: "branch", label: "Staf SPPG", icon: Building2 },
  { value: "supplier", label: "Pemasok", icon: Truck },
  { value: "school", label: "Sekolah", icon: School },
  { value: "central_supervisor", label: "BGN", icon: NotebookPen },
  { value: "regional_supervisor", label: "Kepala Daerah", icon: NotebookPen },
]

export default function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const router = useRouter()
  const resolvedParams = use(searchParams)
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const limit = 10

  const [users, setUsers] = useState<User[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [stats, setStats] = useState({ total: 0, active: 0, admins: 0, needsLinking: 0 })

  const [currentUserRole, setCurrentUserRole] = useState<string>("")
  const [loadingInitial, setLoadingInitial] = useState(true)

  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  // Link User state
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false)
  const [selectedLinkUser, setSelectedLinkUser] = useState<User | null>(null)
  const [linkableEntities, setLinkableEntities] = useState<{ id: string, name: string }[]>([])
  const [selectedEntityId, setSelectedEntityId] = useState<string>("")
  const [loadingLinkOptions, setLoadingLinkOptions] = useState(false)

  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(false)

  // Plan / trial management
  const [isPlanDialogOpen, setIsPlanDialogOpen] = useState(false)
  const [planUser, setPlanUser] = useState<User | null>(null)
  const [planChoice, setPlanChoice] = useState<string>("trial")
  const [extendDays, setExtendDays] = useState<number>(14)
  const [planLoading, setPlanLoading] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    role: "",
    is_active: true,
  })

  useEffect(() => {
    async function fetchData() {
      try {
        const [res, statsResult] = await Promise.all([
          getUsers(page, limit),
          getUserStats()
        ])

        if (res.redirect) {
          router.push(res.redirect)
          return
        }
        if (res.error) {
          console.error(res.error)
          // Handle error state or redirect
        } else {
          setUsers(res.users || [])
          setTotalCount(res.count || 0)
          setCurrentUserRole(res.currentUserRole || "")
        }
        setStats(statsResult)
      } catch (error) {
        console.error("Failed to fetch users", error)
      } finally {
        setLoadingInitial(false)
      }
    }
    fetchData()
  }, [router, page])

  // Filter users
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      (user.full_name?.toLowerCase().includes(search.toLowerCase()) ?? false)
    const matchesRole = roleFilter === "all" || user.role === roleFilter
    return matchesSearch && matchesRole
  })

  const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

  const handleEditClick = (user: User) => {
    setSelectedUser(user)
    setFormData({
      full_name: user.full_name || "",
      phone: user.phone || "",
      role: user.role,
      is_active: user.is_active,
    })
    setIsEditDialogOpen(true)
  }

  const handleDeleteClick = (user: User) => {
    setSelectedUser(user)
    setIsDeleteDialogOpen(true)
  }

  const handleUpdateUser = async () => {
    if (!selectedUser) return
    setLoading(true)

    const res = await updateUser(selectedUser.id, formData)

    if (res?.success) {
      // Update local state
      setUsers(
        users.map((u) =>
          u.id === selectedUser.id
            ? {
              ...u,
              full_name: formData.full_name || null,
              phone: formData.phone || null,
              role: formData.role,
              is_active: formData.is_active,
            }
            : u,
        ),
      )
      setIsEditDialogOpen(false)
      setSelectedUser(null)
    } else {
      alert(res?.error || "Gagal mengupdate pengguna")
    }

    setLoading(false)
  }

  const handleDeleteUser = async () => {
    if (!selectedUser) return
    setLoading(true)

    const res = await deleteUser(selectedUser.id)

    if (res?.success) {
      setUsers(users.filter((u) => u.id !== selectedUser.id))
      setIsDeleteDialogOpen(false)
      setSelectedUser(null)
    } else {
      alert(res?.error || "Gagal menghapus pengguna")
    }

    setLoading(false)
  }

  const handleOpenPlanDialog = (user: User) => {
    setPlanUser(user)
    setPlanChoice(user.plan || "trial")
    setExtendDays(14)
    setIsPlanDialogOpen(true)
  }

  const handleSavePlan = async () => {
    if (!planUser) return
    setPlanLoading(true)
    const res = await setUserPlan(planUser.id, planChoice as "trial" | "active" | "expired" | "suspended", planChoice === "trial" ? extendDays : undefined)
    if (res?.success) {
      const { users } = await getUsers(page, limit)
      if (users) setUsers(users as User[])
      setIsPlanDialogOpen(false)
      setPlanUser(null)
    } else {
      alert(res?.error || "Gagal mengubah paket pengguna")
    }
    setPlanLoading(false)
  }

  const handleCreateUserSuccess = async () => {
    // Refresh list
    const { users } = await getUsers()
    if (users) setUsers(users)
    setIsAddDialogOpen(false)
  }

  const handleOpenLinkDialog = async (user: User) => {
    setSelectedLinkUser(user)
    setLinkableEntities([])
    setSelectedEntityId("")
    setIsLinkDialogOpen(true)
    setLoadingLinkOptions(true)

    const res = await getLinkableEntities(user.role)
    if (res.data) {
      setLinkableEntities(res.data)
    } else {
      alert(res.error || "Gagal memuat opsi tautan")
    }
    setLoadingLinkOptions(false)
  }

  const handleLinkUser = async () => {
    if (!selectedLinkUser || !selectedEntityId) return
    setLoading(true)

    const res = await linkUserToEntity(selectedLinkUser.id, selectedEntityId, selectedLinkUser.role)

    if (res.success) {
      // Refresh list
      const { users } = await getUsers()
      if (users) setUsers(users)
      setIsLinkDialogOpen(false)
    } else {
      alert(res.error || "Gagal menautkan pengguna")
    }
    setLoading(false)
  }

  const getRoleBadgeVariant = (role: string) => {
    if (role == "admin") {
      return "secondary"
    } if (role == "branch" || role == "school" || role == "supplier" || role == "organization") {
      return "default"
    } else {
      return "outline"
    }
  }

  const formatRole = (role: string) => {
    return role.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Manajemen Pengguna</h1>
          <p className="text-muted-foreground">Kelola akun pengguna dan izin</p>
        </div>
        {currentUserRole === "admin" && (
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Tambah Pengguna
          </Button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Pengguna</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pengguna Aktif</CardTitle>
            <UserCheck className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Administrator</CardTitle>
            <Shield className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.admins}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Perlu Dihubungkan</CardTitle>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.needsLinking}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Semua Pengguna</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari nama atau email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter berdasarkan peran" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Peran</SelectItem>
                  {roles.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loadingInitial ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mb-4" />
              <p>Tidak ada pengguna ditemukan</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pengguna</TableHead>
                  <TableHead>Peran</TableHead>
                  <TableHead>Telepon</TableHead>
                  <TableHead>Bergabung</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Paket</TableHead>
                  <TableHead>Terhubung</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                          {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium">{user.full_name || "Tanpa nama"}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getRoleBadgeVariant(user.role)}>{formatRole(user.role)}</Badge>
                    </TableCell>
                    <TableCell>{user.phone || <span className="text-muted-foreground">-</span>}</TableCell>
                    <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={user.is_active ? "default" : "secondary"} className={user.is_active ? "bg-green-600 hover:bg-green-600" : ""}>
                        {user.is_active ? "Aktif" : "Tidak Aktif"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <PlanBadge plan={user.plan} trialEndsAt={user.trial_ends_at} />
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.is_linked ? "default" : "outline"} className={user.is_linked ? "bg-blue-600 hover:bg-blue-600" : ""}>
                        {user.is_linked ? "Ya" : "Tidak"}
                      </Badge>
                    </TableCell>
                    <TableCell className="flex gap-1">
                      {currentUserRole === "admin" && !user.is_linked && ["organization", "branch", "supplier", "school"].includes(user.role) && (
                        <Button variant="ghost" size="sm" title="Hubungkan" onClick={() => handleOpenLinkDialog(user)} className="text-blue-600 hover:text-blue-700 cursor-pointer">
                          <LinkIcon className="h-4 w-4" />
                        </Button>
                      )}
                      {currentUserRole === "admin" && !user.is_linked && (
                        <Button variant="ghost" size="sm" title="Ubah" onClick={() => handleEditClick(user)} className="cursor-pointer">
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      {currentUserRole === "admin" && (
                        <Button variant="ghost" size="sm" title="Kelola Paket" onClick={() => handleOpenPlanDialog(user)} className="text-amber-600 hover:text-amber-700 cursor-pointer">
                          <CreditCard className="h-4 w-4" />
                        </Button>
                      )}
                      {currentUserRole === "admin" && (
                        <Button variant="ghost" size="sm" title="Hapus" onClick={() => handleDeleteClick(user)} className="text-destructive hover:text-destructive cursor-pointer">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {totalPages > 1 && (
            <div className="mt-4">
              <Pagination currentPage={page} totalPages={totalPages} baseUrl="/users" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Pengguna</DialogTitle>
            <DialogDescription>Perbarui informasi dan izin pengguna</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={selectedUser?.email || ""} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="full_name">Nama Lengkap</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                placeholder="Masukkan nama lengkap"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Telepon</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Masukkan nomor telepon"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Peran</Label>
              <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih peran" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="active">Status Aktif</Label>
                <p className="text-sm text-muted-foreground">Aktifkan akses pengguna ini</p>
              </div>
              <Switch
                id="active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleUpdateUser} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan Perubahan"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Plan / trial dialog */}
      <Dialog open={isPlanDialogOpen} onOpenChange={setIsPlanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kelola Paket</DialogTitle>
            <DialogDescription>
              Atur langganan untuk <span className="font-semibold">{planUser?.full_name || planUser?.email}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Paket</Label>
              <Select value={planChoice} onValueChange={setPlanChoice}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih paket" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="trial">Uji Coba (Trial)</SelectItem>
                  <SelectItem value="active">Aktif (Berbayar)</SelectItem>
                  <SelectItem value="expired">Kedaluwarsa</SelectItem>
                  <SelectItem value="suspended">Ditangguhkan</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {planChoice === "trial" && (
              <div className="space-y-2">
                <Label htmlFor="extendDays">Perpanjang (hari ke depan)</Label>
                <Input
                  id="extendDays"
                  type="number"
                  min={1}
                  value={extendDays}
                  onChange={(e) => setExtendDays(Number(e.target.value) || 14)}
                />
                <p className="text-xs text-muted-foreground">
                  Trial berakhir: {planUser?.trial_ends_at ? new Date(planUser.trial_ends_at).toLocaleDateString() : "-"}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPlanDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSavePlan} disabled={planLoading}>
              {planLoading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Menyimpan...</>) : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add User Shared Dialog */}
      <CreateUserDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleCreateUserSuccess}
      />



      {/* Link User Dialog */}
      <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hubungkan Pengguna</DialogTitle>
            <DialogDescription>
              Hubungkan pengguna <span className="font-semibold">{selectedLinkUser?.full_name || selectedLinkUser?.email}</span> ke entitas <span className="font-semibold capitalize">{selectedLinkUser ? formatRole(selectedLinkUser.role) : ""}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="entity-select">Pilih {selectedLinkUser ? formatRole(selectedLinkUser.role) : "Entitas"}</Label>
              {loadingLinkOptions ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memuat pilihan...
                </div>
              ) : linkableEntities.length === 0 ? (
                <div className="text-sm text-muted-foreground p-2 bg-muted rounded-md text-center">
                  Tidak ada data tersedia.
                </div>
              ) : (
                <Select value={selectedEntityId} onValueChange={setSelectedEntityId}>
                  <SelectTrigger id="entity-select">
                    <SelectValue placeholder="Pilih yang akan dihubungkan" />
                  </SelectTrigger>
                  <SelectContent>
                    {linkableEntities.map((entity) => (
                      <SelectItem key={entity.id} value={entity.id}>
                        {entity.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLinkDialogOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={handleLinkUser}
              disabled={loading || !selectedEntityId || linkableEntities.length === 0}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menghubungkan...
                </>
              ) : (
                "Hubungkan"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Pengguna</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus {selectedUser?.full_name || selectedUser?.email}? Tindakan ini tidak dapat
              dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive hover:bg-destructive/90"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menghapus...
                </>
              ) : (
                "Hapus"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
