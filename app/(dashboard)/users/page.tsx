"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Search, Trash2, Users, Shield, Building2, Truck, School, NotebookPen, Landmark, Loader2, Edit, UserPlus, Link as LinkIcon } from "lucide-react"
import { getUsers, updateUser, deleteUser, createUser, getLinkableEntities, linkUserToEntity } from "./actions"
import { Switch } from "@/components/ui/switch"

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

export default function UsersPage() {
  const router = useRouter()

  const [users, setUsers] = useState<User[]>([])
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

  // Form state
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    role: "",
    is_active: true,
  })

  // Add User Form State
  const [addFormData, setAddFormData] = useState({
    email: "",
    password: "",
    full_name: "",
    phone: "",
    role: "organization", // Default role
  })

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await getUsers()

        if (res.redirect) {
          router.push(res.redirect)
          return
        }
        if (res.error) {
          console.error(res.error)
          // Handle error state or redirect
        } else {
          setUsers(res.users || [])
          setCurrentUserRole(res.currentUserRole || "")
        }
      } catch (error) {
        console.error("Failed to fetch users", error)
      } finally {
        setLoadingInitial(false)
      }
    }
    fetchData()
  }, [router])

  // Filter users
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      (user.full_name?.toLowerCase().includes(search.toLowerCase()) ?? false)
    const matchesRole = roleFilter === "all" || user.role === roleFilter
    return matchesSearch && matchesRole
  })

  // Stats
  const stats = {
    total: users.length,
    admins: users.filter((u) => u.role === "admin").length,
    organizations: users.filter((u) => u.role === "organization").length,
    branchStaff: users.filter((u) => u.role === "branch").length,
    suppliers: users.filter((u) => u.role === "supplier").length,
    schools: users.filter((u) => u.role === "school").length,
    centralSupervisors: users.filter((u) => u.role === "central_supervisor").length,
    regionalSupervisors: users.filter((u) => u.role === "regional_supervisor").length,
  }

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

  const handleCreateUser = async () => {
    setLoading(true)

    const res = await createUser(addFormData)

    if (res?.success) {
      // Refresh list
      const { users } = await getUsers()
      if (users) setUsers(users)

      setIsAddDialogOpen(false)
      setAddFormData({
        email: "",
        password: "",
        full_name: "",
        phone: "",
        role: "organization",
      })
    } else {
      alert(res?.error || "Gagal membuat pengguna")
    }

    setLoading(false)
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

  if (loadingInitial) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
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
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pengguna</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Administrator</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.admins}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Yayasan</CardTitle>
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.organizations}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Staf SPPG</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.branchStaff}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pemasok</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.suppliers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sekolah</CardTitle>
            <School className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.schools}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">BGN</CardTitle>
            <NotebookPen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.centralSupervisors}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kepala Daerah</CardTitle>
            <NotebookPen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.regionalSupervisors}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Semua Pengguna</CardTitle>
          <CardDescription>Lihat dan kelola akun pengguna di seluruh sistem</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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

          {/* Users Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pengguna</TableHead>
                  <TableHead>Peran</TableHead>
                  <TableHead>Telepon</TableHead>
                  <TableHead>Bergabung</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Terhubung</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      Tidak ada pengguna ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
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
                          <Button variant="ghost" size="sm" title="Hapus" onClick={() => handleDeleteClick(user)} className="text-destructive hover:text-destructive cursor-pointer">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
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

      {/* Add User Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Pengguna Baru</DialogTitle>
            <DialogDescription>Masukkan detail pengguna baru</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="add-email">Email</Label>
              <Input
                id="add-email"
                type="email"
                value={addFormData.email}
                onChange={(e) => setAddFormData({ ...addFormData, email: e.target.value })}
                placeholder="nama@email.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-password">Password</Label>
              <Input
                id="add-password"
                type="password"
                value={addFormData.password}
                onChange={(e) => setAddFormData({ ...addFormData, password: e.target.value })}
                placeholder="********"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-name">Nama Lengkap</Label>
              <Input
                id="add-name"
                value={addFormData.full_name}
                onChange={(e) => setAddFormData({ ...addFormData, full_name: e.target.value })}
                placeholder="Nama Lengkap"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-phone">Telepon</Label>
              <Input
                id="add-phone"
                value={addFormData.phone}
                onChange={(e) => setAddFormData({ ...addFormData, phone: e.target.value })}
                placeholder="08123456789"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-role">Peran</Label>
              <Select value={addFormData.role} onValueChange={(value) => setAddFormData({ ...addFormData, role: value })}>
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleCreateUser} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menambahkan...
                </>
              ) : (
                "Tambah Pengguna"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>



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
