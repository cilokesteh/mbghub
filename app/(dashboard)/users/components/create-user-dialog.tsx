"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Shield, Building2, Truck, School, NotebookPen, Landmark } from "lucide-react"
import { createUser } from "../actions"

const roles = [
    { value: "admin", label: "Administrator", icon: Shield },
    { value: "organization", label: "Yayasan", icon: Landmark },
    { value: "branch", label: "Staf SPPG", icon: Building2 },
    { value: "supplier", label: "Pemasok", icon: Truck },
    { value: "school", label: "Sekolah", icon: School },
    { value: "central_supervisor", label: "BGN", icon: NotebookPen },
    { value: "regional_supervisor", label: "Kepala Daerah", icon: NotebookPen },
]

interface CreateUserDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess?: (user: any) => void
    defaultEmail?: string
    defaultRole?: string
    hideRoleSelection?: boolean
}

export function CreateUserDialog({
    open,
    onOpenChange,
    onSuccess,
    defaultEmail = "",
    defaultRole = "organization",
    hideRoleSelection = false
}: CreateUserDialogProps) {
    const [loading, setLoading] = useState(false)

    const [addFormData, setAddFormData] = useState({
        email: defaultEmail,
        password: "",
        full_name: "",
        phone: "",
        role: defaultRole,
    })

    // Synchronize dynamic default values
    useEffect(() => {
        if (open) {
            setAddFormData(prev => ({
                ...prev,
                email: defaultEmail || prev.email,
                role: defaultRole || prev.role,
            }))
        }
    }, [open, defaultEmail, defaultRole])

    const handleCreateUser = async () => {
        setLoading(true)

        const res = await createUser(addFormData)

        if (res?.success) {
            if (onSuccess) {
                onSuccess(addFormData)
            }
            onOpenChange(false)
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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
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
                    {!hideRoleSelection && (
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
                    )}
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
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
    )
}
