import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { School, Plus, MapPin, Users, Building2 } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"

export default async function SchoolsPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>
}) {
    const supabase = await createClient()
    const resolvedParams = await searchParams
    const page = Number(resolvedParams?.page) || 1
    const pageSize = 9
    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    // Fetch user profile to check role
    const { data: { user } } = await supabase.auth.getUser()
    let branchId = null

    if (user) {
        if (user) {
            const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
            if (profile?.role === "branch") {
                const { data: branchUser } = await supabase
                    .from("branch_users")
                    .select("branch_id")
                    .eq("user_id", user.id)
                    .single()
                branchId = branchUser?.branch_id
            }
        }
    }

    // Fetch schools with pagination
    let query = supabase
        .from("schools")
        .select("*, branches(name)", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(start, end)

    if (branchId) {
        query = query.eq("branch_id", branchId)
    }

    const { data: schools, count } = await query

    const totalPages = count ? Math.ceil(count / pageSize) : 1

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Sekolah</h1>
                    <p className="text-muted-foreground">Kelola data sekolah dalam jaringan</p>
                </div>
                <Link href="/schools/new">
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Tambah Sekolah
                    </Button>
                </Link>
            </div>

            {schools && schools.length > 0 ? (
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
                        <Link href="/schools/new">
                            <Button>
                                <Plus className="mr-2 h-4 w-4" />
                                Tambah Sekolah
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
