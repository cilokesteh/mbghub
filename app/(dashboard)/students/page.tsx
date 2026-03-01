"use client"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { getStudents } from "./actions"
import { Student } from "@/lib/types/database"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Plus, Users, ShieldAlert, Loader2 } from "lucide-react"
import { Pagination } from "@/components/ui/pagination"
import { useRouter } from "next/navigation"

export default function StudentsDashboard({
    searchParams,
}: {
    searchParams: Promise<{ page?: string; search?: string }>
}) {
    const router = useRouter()
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const searchQuery = resolvedParams?.search || ""
    const limit = 10

    const [students, setStudents] = useState<Student[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [loading, setLoading] = useState(true)
    const [searchInput, setSearchInput] = useState(searchQuery)

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            try {
                const studentsResult = await getStudents(undefined, page, limit, searchQuery)
                setStudents(studentsResult.items as any)
                setTotalCount(studentsResult.count)
            } catch (error) {
                console.error("Failed to fetch students data:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [page, searchQuery])

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault()
        router.push(`/students?search=${encodeURIComponent(searchInput)}`)
    }

    const totalPages = totalCount ? Math.ceil(totalCount / limit) : 1

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Student Management</h1>
                    <p className="text-muted-foreground">Manage student data and health checks.</p>
                </div>
                <Button asChild className="shrink-0 gap-2">
                    <Link href="/students/new">
                        <Plus className="h-4 w-4" />
                        Add Student
                    </Link>
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Registered Students</CardTitle>
                        <Users className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalCount}</div>
                        <p className="text-xs text-muted-foreground mt-1">Found in current search</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle>Students List</CardTitle>
                            <CardDescription>All students registered to your school</CardDescription>
                        </div>
                        <form onSubmit={handleSearch} className="relative w-full sm:w-[300px]">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search Name or NISN..."
                                className="pl-8"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                            />
                        </form>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : students.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                            <ShieldAlert className="h-12 w-12 mb-4" />
                            <p>No students found</p>
                        </div>
                    ) : (
                        <div className="border rounded-md">
                            <Table>
                                <TableHeader className="bg-muted/50">
                                    <TableRow>
                                        <TableHead>NISN</TableHead>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Class</TableHead>
                                        <TableHead>Gender</TableHead>
                                        <TableHead>School</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {students.map((student) => (
                                        <TableRow key={student.id}>
                                            <TableCell className="font-mono text-xs">{student.nisn || "-"}</TableCell>
                                            <TableCell className="font-medium">{student.name}</TableCell>
                                            <TableCell>{student.class || "-"}</TableCell>
                                            <TableCell>{student.gender || "-"}</TableCell>
                                            <TableCell>{student.school?.name || "-"}</TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm" asChild>
                                                    <Link href={`/students/${student.id}`}>Detail</Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                    {totalPages > 1 && (
                        <div className="mt-4">
                            <Pagination currentPage={page} totalPages={totalPages} baseUrl={`/students${searchQuery ? `?search=${searchQuery}` : ""}`} />
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
