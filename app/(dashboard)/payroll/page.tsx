"use client"

import { useState, useEffect, use } from "react"
import { upsertEmployeeProfile, getPayrollForBranch, PayrollRecord } from "@/app/(dashboard)/payroll/actions"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Pagination } from "@/components/ui/pagination"
import { Loader2, Calendar, User, Pencil } from "lucide-react"

// Simple helper to format role text
const ROLE_MAPPINGS: Record<string, string> = {
    owner: "Pemilik",
    manager: "Manajer",
    staff: "Staf",
    driver: "Supir",
    field_assistant: "Asisten Lapangan",
    preparation_coordinator: "Koordinator Persiapan",
    preparation: "Persiapan",
    processing_coordinator: "Koordinator Pemrosesan",
    processing: "Pemrosesan",
    packing_coordinator: "Koordinator Pengemasan",
    packing: "Pengemasan",
    distribution_coordinator: "Koordinator Distribusi",
    distribution: "Distribusi",
    washing_coordinator: "Koordinator Pencucian",
    washing: "Pencucian",
    cleaning_service: "Kebersihan",
    security: "Satpam"
}

const formatRole = (role: string) => {
    return ROLE_MAPPINGS[role] || role.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

export default function PayrollPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>
}) {
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const limit = 10

    const [payrollData, setPayrollData] = useState<PayrollRecord[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [loading, setLoading] = useState(true)
    const [editingRecord, setEditingRecord] = useState<PayrollRecord | null>(null)
    const [editLoading, setEditLoading] = useState(false)
    const [editData, setEditData] = useState({ dailySalary: 0, accountNo: '' })

    const fetchPayroll = async () => {
        setLoading(true)
        const res = await getPayrollForBranch(page, limit)
        if (res.success && res.data) {
            setPayrollData(res.data)
            setTotalCount(res.count || 0)
        }
        setLoading(false)
    }

    useEffect(() => {
        fetchPayroll();
    }, [page])

    const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

    const handleEditClick = (record: PayrollRecord) => {
        setEditingRecord(record)
        setEditData({
            dailySalary: record.daily_salary,
            accountNo: record.account_no || ''
        })
    }

    const handleSaveProfile = async () => {
        if (!editingRecord) return
        setEditLoading(true)
        const res = await upsertEmployeeProfile(
            editingRecord.profile_id,
            editData.dailySalary,
            editData.accountNo || null
        )
        if (res.success) {
            await fetchPayroll()
            setEditingRecord(null)
        } else {
            alert(res.error || "Gagal menyimpan data")
        }
        setEditLoading(false)
    }

    if (loading && payrollData.length === 0) {
        return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-slate-400 w-10 h-10" /></div>
    }

    return (
        <div className="space-y-6 container mx-auto p-4 max-w-7xl">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Penggajian Staf</h1>
                <p className="text-muted-foreground flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Melihat estimasi gaji bulan ini
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Rincian Gaji</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-slate-50 dark:bg-slate-900 border-none">
                                <TableHead>Nama Karyawan</TableHead>
                                <TableHead>Jabatan</TableHead>
                                <TableHead>Nomer Rekening</TableHead>
                                <TableHead className="text-right">Gaji Harian</TableHead>
                                <TableHead className="text-center">Hari Kerja</TableHead>
                                <TableHead className="text-center">Total Jam</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                                <TableHead className="text-right text-emerald-600 font-bold">Total Gaji</TableHead>
                                <TableHead className="text-center w-[80px]">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payrollData.length === 0 && !loading ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center text-slate-500 py-8">
                                        Tidak ada data gaji yang tersedia untuk periode ini.
                                    </TableCell>
                                </TableRow>
                            ) : null}
                            {payrollData.map((record) => (
                                <TableRow key={record.profile_id} className="hover:bg-slate-50/50">
                                    <TableCell className="font-medium text-slate-700">{record.full_name}</TableCell>
                                    <TableCell className="font-medium text-slate-700">{formatRole(record.role)}</TableCell>
                                    <TableCell className="text-slate-600 font-mono text-sm">{record.account_no || '-'}</TableCell>
                                    <TableCell className="text-right text-slate-500 font-mono">
                                        Rp {record.daily_salary.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-center text-slate-600">
                                        {record.days_worked} hari
                                    </TableCell>
                                    <TableCell className="text-center text-slate-600">
                                        <span className="font-medium">{record.total_work_hours}</span> jam
                                    </TableCell>
                                    <TableCell className="text-center space-x-2">
                                        {record.underwork_flag && (
                                            <Badge variant="destructive" className="bg-red-100 text-red-700 hover:bg-red-200">
                                                Kurang Jam Kerja
                                            </Badge>
                                        )}
                                        {record.overwork_flag && (
                                            <Badge variant="outline" className="border-emerald-500 text-emerald-600">
                                                Lembur
                                            </Badge>
                                        )}
                                        {!record.underwork_flag && !record.overwork_flag && (
                                            <span className="text-slate-400 text-sm italic">Standar</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right font-bold text-lg text-emerald-600">
                                        Rp {record.total_wages.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <Button variant="ghost" size="icon" onClick={() => handleEditClick(record)}>
                                            <Pencil className="h-4 w-4 text-slate-500 hover:text-slate-900" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    {totalPages > 1 && (
                        <div className="mt-4">
                            <Pagination currentPage={page} totalPages={totalPages} baseUrl="/payroll" />
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Edit Profile Dialog */}
            <Dialog open={!!editingRecord} onOpenChange={(open) => !open && setEditingRecord(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Edit Profil Penggajian</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-medium">Nama Karyawan</Label>
                            <Input value={editingRecord?.full_name || ''} disabled className="bg-slate-50" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="daily-salary" className="text-sm font-medium">Gaji Harian (Rp)</Label>
                            <Input
                                id="daily-salary"
                                type="number"
                                value={editData.dailySalary}
                                onChange={(e) => setEditData({ ...editData, dailySalary: Number(e.target.value) })}
                                placeholder="Contoh: 150000"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="account-no" className="text-sm font-medium">Nomer Rekening</Label>
                            <Input
                                id="account-no"
                                type="text"
                                value={editData.accountNo}
                                onChange={(e) => setEditData({ ...editData, accountNo: e.target.value })}
                                placeholder="Contoh: BNI 1234567890"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditingRecord(null)} disabled={editLoading}>
                            Batal
                        </Button>
                        <Button onClick={handleSaveProfile} disabled={editLoading}>
                            {editLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Simpan Perubahan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
