"use client"

import { useState, useEffect } from "react"
import { getPayrollForBranch, PayrollRecord } from "@/app/(dashboard)/payroll/actions"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Loader2, Calendar } from "lucide-react"

export default function PayrollPage() {
    const [payrollData, setPayrollData] = useState<PayrollRecord[]>([])
    const [loading, setLoading] = useState(true)

    // Example branch ID - usually determined by auth context
    // In a real app this would use the user's branch ID from context or auth session.
    const [branchId, setBranchId] = useState<string | null>(null) // Will populate in useEffect

    useEffect(() => {
        // In actual implementation, we'd fetch the current user's branch ID.
        // For demo purposes, we call the API and let backend derive it if no ID passed (or we mock it).
        const fetchPayroll = async () => {
            const res = await getPayrollForBranch(branchId!) // Will fail if RLS isn't matched nicely, adapt as necessary.
            if (res.success && res.data) {
                setPayrollData(res.data)
            }
            setLoading(false)
        }

        // Replace with auth hook call to grab explicit branchID before fetch.
        fetchPayroll();
    }, [branchId])

    if (loading) {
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
                                <TableHead className="text-right">Gaji Harian</TableHead>
                                <TableHead className="text-center">Hari Kerja</TableHead>
                                <TableHead className="text-center">Total Jam</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                                <TableHead className="text-right text-emerald-600 font-bold">Total Gaji</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payrollData.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center text-slate-500 py-8">
                                        Tidak ada data gaji yang tersedia untuk periode ini.
                                    </TableCell>
                                </TableRow>
                            ) : null}
                            {payrollData.map((record) => (
                                <TableRow key={record.profile_id} className="hover:bg-slate-50/50">
                                    <TableCell className="font-medium text-slate-700">{record.full_name}</TableCell>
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
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
