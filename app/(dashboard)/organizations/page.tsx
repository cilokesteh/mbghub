import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Building2, Plus, MapPin, Phone, Mail } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"

export default async function OrganizationsPage({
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

    // Fetch organizations with pagination
    const { data: organizations, count } = await supabase
        .from("organizations")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(start, end)

    const totalPages = count ? Math.ceil(count / pageSize) : 1

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Yayasan</h1>
                    <p className="text-muted-foreground">Kelola data yayasan</p>
                </div>
                <Link href="/organizations/new">
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Tambah Yayasan
                    </Button>
                </Link>
            </div>

            {organizations && organizations.length > 0 ? (
                <>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {organizations.map((org) => (
                            <Link key={org.id} href={`/organizations/${org.id}`}>
                                <Card className="hover:bg-card/80 transition-colors cursor-pointer h-full">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                                                    <Building2 className="h-5 w-5 text-primary" />
                                                </div>
                                                <div>
                                                    <CardTitle className="text-base">{org.name}</CardTitle>
                                                    <CardDescription>
                                                        {org.city}, {org.province}
                                                    </CardDescription>
                                                </div>
                                            </div>
                                            <Badge variant={org.is_active ? "default" : "secondary"}>
                                                {org.is_active ? "Aktif" : "Tidak Aktif"}
                                            </Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        {org.address && (
                                            <div className="flex items-start gap-2 text-sm text-muted-foreground">
                                                <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                                                <span>{org.address}</span>
                                            </div>
                                        )}
                                        {org.contact_phone && (
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <Phone className="h-4 w-4 shrink-0" />
                                                <span>{org.contact_phone}</span>
                                            </div>
                                        )}
                                        {org.email && (
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <Mail className="h-4 w-4 shrink-0" />
                                                <span>{org.email}</span>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </Link>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <Pagination currentPage={page} totalPages={totalPages} baseUrl="/organizations" />
                    )}
                </>
            ) : (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                        <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-medium mb-2">Belum ada Yayasan</h3>
                        <p className="text-muted-foreground text-center mb-4">Mulai dengan menambahkan yayasan pertama Anda</p>
                        <Link href="/organizations/new">
                            <Button>
                                <Plus className="mr-2 h-4 w-4" />
                                Tambah Yayasan
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
