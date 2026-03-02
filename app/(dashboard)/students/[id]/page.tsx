"use client"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { getStudentById, deleteStudent } from "./actions"
import { deleteStudentHealthCheck } from "./health-checks/new/actions"
import { Student } from "@/lib/types/database"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Edit, Plus, Trash2, HeartPulse, Loader2, Calendar } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

export default function StudentDetailPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const resolvedParams = use(params)
    const router = useRouter()
    const [student, setStudent] = useState<Student | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchStudent() {
            setLoading(true)
            const data = await getStudentById(resolvedParams.id)
            if (data) setStudent(data as Student)
            setLoading(false)
        }
        fetchStudent()
    }, [resolvedParams.id])

    const handleDeleteStudent = async () => {
        if (!confirm("Apakah Anda yakin ingin menghapus siswa ini dan seluruh catatan kesehatannya?")) return
        const res = await deleteStudent(resolvedParams.id)
        if (res?.error) {
            toast.error(res.error)
        } else {
            toast.success("Siswa berhasil dihapus")
            router.push("/students")
        }
    }

    const handleDeleteHealthCheck = async (checkId: string) => {
        if (!confirm("Apakah Anda yakin ingin menghapus catatan pemeriksaan kesehatan ini?")) return
        const res = await deleteStudentHealthCheck(checkId, resolvedParams.id)
        if (res?.error) {
            toast.error(res.error)
        } else {
            toast.success("Pemeriksaan kesehatan berhasil dihapus")
            if (student) {
                setStudent({
                    ...student,
                    health_checks: (student.health_checks as any)?.filter((hc: any) => hc.id !== checkId)
                })
            }
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (!student) return <div>Siswa tidak ditemukan</div>

    const healthChecks = (student as any).student_health_checks || []

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/students">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <span>Kembali ke Daftar Siswa</span>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" asChild>
                        <Link href={`/students/${student.id}/edit`}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Siswa
                        </Link>
                    </Button>
                    <Button variant="destructive" onClick={handleDeleteStudent}>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Hapus Siswa
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Informasi Siswa</CardTitle>
                        <CardDescription>Detail pribadi dan info akademik.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">NISN</p>
                                <p className="font-medium">{student.nisn || "-"}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Status</p>
                                <Badge variant="default">Aktif</Badge>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Nama Lengkap</p>
                                <p className="font-medium">{student.name}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Kelas</p>
                                <p className="font-medium">{student.class || "-"}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Jenis Kelamin</p>
                                <p className="font-medium">{student.gender || "-"}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Alergi Makanan</p>
                                <p className="font-medium text-red-600">{student.food_allergies || "Tidak ada"}</p>
                            </div>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Info Tambahan</p>
                            <p className="text-sm whitespace-pre-wrap mt-1">{student.information || "-"}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Ringkasan Kesehatan</CardTitle>
                        <CardDescription>Ringkasan riwayat dan pemeriksaan terakhir.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {healthChecks.length > 0 ? (
                            <div className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <Calendar className="h-8 w-8 text-primary" />
                                    <div>
                                        <p className="text-sm font-medium">Pemeriksaan Terakhir</p>
                                        <p className="text-2xl font-bold">{new Date(healthChecks[0].check_date).toLocaleDateString('id-ID')}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Tinggi / Berat</p>
                                        <p className="font-medium">{healthChecks[0].height_cm || "-"} cm / {healthChecks[0].weight_kg || "-"} kg</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Tekanan Darah</p>
                                        <p className="font-medium">{healthChecks[0].blood_pressure || "-"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Snellen</p>
                                        <p className="font-medium">{healthChecks[0].snellen_chart_m || "-"}</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
                                <HeartPulse className="h-10 w-10 mb-2 opacity-20" />
                                <p>Belum ada pemeriksaan kesehatan yang dicatat.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Catatan Pemeriksaan Kesehatan</CardTitle>
                        <CardDescription>Riwayat pemantauan kesehatan bulanan.</CardDescription>
                    </div>
                    <Button asChild gap-2>
                        <Link href={`/students/${student.id}/health-checks/new`}>
                            <Plus className="h-4 w-4" />
                            Catat Pemeriksaan Kesehatan
                        </Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    {healthChecks.length === 0 ? (
                        <div className="text-center py-6 text-muted-foreground border rounded-md">
                            Catatan tidak ditemukan.
                        </div>
                    ) : (
                        <div className="border rounded-md">
                            <Table>
                                <TableHeader className="bg-muted/50">
                                    <TableRow>
                                        <TableHead>Tanggal</TableHead>
                                        <TableHead>Tinggi (cm)</TableHead>
                                        <TableHead>Berat (kg)</TableHead>
                                        <TableHead>TD</TableHead>
                                        <TableHead>Snellen</TableHead>
                                        <TableHead>Gula</TableHead>
                                        <TableHead>Kondisi</TableHead>
                                        <TableHead>Dicatat Oleh</TableHead>
                                        <TableHead></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {healthChecks.map((hc: any) => (
                                        <TableRow key={hc.id}>
                                            <TableCell className="font-medium">{new Date(hc.check_date).toLocaleDateString('id-ID')}</TableCell>
                                            <TableCell>{hc.height_cm || "-"}</TableCell>
                                            <TableCell>{hc.weight_kg || "-"}</TableCell>
                                            <TableCell>{hc.blood_pressure || "-"}</TableCell>
                                            <TableCell>{hc.snellen_chart_m || "-"}</TableCell>
                                            <TableCell>{hc.blood_sugar || "-"}</TableCell>
                                            <TableCell>
                                                <div className="flex gap-1 flex-wrap">
                                                    {hc.smoking && <Badge variant="destructive" className="text-[10px]">Smoke</Badge>}
                                                    {hc.tuberculosis && <Badge variant="destructive" className="text-[10px]">TB</Badge>}
                                                    {hc.hepatitis && <Badge variant="destructive" className="text-[10px]">Hep</Badge>}
                                                    {(!hc.smoking && !hc.tuberculosis && !hc.hepatitis) && <span className="text-muted-foreground text-xs">-</span>}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-xs">{hc.profiles?.full_name || "-"}</TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => handleDeleteHealthCheck(hc.id)}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
