"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { School, Plus, MapPin, Users, Building2, Loader2 } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getSchools, type GetSchoolsResult, type SchoolWithBranch } from "./actions"

export default function SchoolsPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>
}) {
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const pageSize = 9

    const [data, setData] = useState<GetSchoolsResult | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            try {
                const result = await getSchools(page, pageSize)
                setData(result)
            } catch (error) {
                console.error("Failed to fetch schools:", error)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [page])

    const schools = data?.schools || []
    const count = data?.count || 0
    const totalPages = count ? Math.ceil(count / pageSize) : 1
    const currentUserRole = data?.currentUserRole

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Sekolah</h1>
                    <p className="text-muted-foreground">Kelola data sekolah dalam jaringan</p>
                </div>
                {currentUserRole !== "organization" && (
                    <Link href="/schools/new">
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            Tambah Sekolah
                        </Button>
                    </Link>
                )}
            </div>

            {loading ? (
                <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            ) : schools && schools.length > 0 ? (
                <>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {schools.map((school) => (
                            <Link key={school.id} href={`/schools/${school.id}`}>
                                <Card className="hover:bg-card/80 transition-colors cursor-pointer h-full">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                                                    <School className="h-5 w-5 text-primary" />
                                                </div>
                                                <div>
                                                    <CardTitle className="text-base">{school.name}</CardTitle>
                                                    <CardDescription>
                                                        {school.city || school.district}
                                                    </CardDescription>
                                                </div>
                                            </div>
                                            <Badge variant={school.is_active ? "default" : "secondary"}>
                                                {school.is_active ? "Aktif" : "Tidak Aktif"}
                                            </Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        {school.branches?.name && (
                                            <div className="flex items-center gap-2 text-sm text-primary font-medium">
                                                <Building2 className="h-4 w-4 shrink-0" />
                                                <span>{school.branches.name}</span>
                                            </div>
                                        )}
                                        {school.address && (
                                            <div className="flex items-start gap-2 text-sm text-muted-foreground">
                                                <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                                                <span>{school.address}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2 border-t border-border">
                                            <Users className="h-4 w-4 shrink-0" />
                                            <span>{school.total_students || 0} siswa</span>
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <Pagination currentPage={page} totalPages={totalPages} baseUrl="/schools" />
                    )}
                </>
            ) : (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                        <School className="h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-medium mb-2">Belum ada Sekolah</h3>
                        <p className="text-muted-foreground text-center mb-4">Mulai dengan menambahkan sekolah pertama Anda</p>
                        {currentUserRole !== "organization" && (
                            <Link href="/schools/new">
                                <Button>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Tambah Sekolah
                                </Button>
                            </Link>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
