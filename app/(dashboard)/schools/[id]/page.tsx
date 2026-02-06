import { createClient } from "@/lib/supabase/server"
import { notFound, redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, School, MapPin, Phone, Mail, Users, Edit, Building2 } from "lucide-react"
import Link from "next/link"

export default async function SchoolDetailPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const supabase = await createClient()

    const { data: school } = await supabase
        .from("schools")
        .select("*, branches(name, id)")
        .eq("id", id)
        .single()

    if (!school) {
        notFound()
    }

    // Ownership check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        redirect("/login")
    }

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role === "branch") {
        const { data: branchUser } = await supabase
            .from("branch_users")
            .select("branch_id")
            .eq("user_id", user.id)
            .single()

        if (school.branch_id !== branchUser?.branch_id) {
            // Redirect if trying to access another branch's school
            const { redirect } = await import("next/navigation")
            redirect("/schools")
        }
    }

    // Fetch related users (School users)
    const { data: schoolUsers } = await supabase
        .from("school_users")
        .select("*, profiles(*)")
        .eq("school_id", id)

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    {(profile?.role === "school") ? null : (
                        <Link href="/schools">
                            <Button variant="ghost" size="icon">
                                <ArrowLeft className="h-5 w-5" />
                            </Button>
                        </Link>
                    )}
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-foreground">{school.name}</h1>
                            <Badge variant={school.is_active ? "default" : "secondary"}>
                                {school.is_active ? "Aktif" : "Tidak Aktif"}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground">
                            {school.city}, {school.province}
                        </p>
                    </div>
                </div>
                <Link href={`/schools/${id}/edit`}>
                    <Button variant="outline">
                        <Edit className="mr-2 h-4 w-4" />
                        Ubah Sekolah
                    </Button>
                </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* School Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>Detail Sekolah</CardTitle>
                        <CardDescription>Informasi umum</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-start gap-3">
                            <School className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="font-medium">{school.name}</p>
                                {school.npsn && <p className="text-sm text-muted-foreground">NPSN: {school.npsn}</p>}
                            </div>
                        </div>
                        {school.branches && (
                            <div className="flex items-start gap-3">
                                <Building2 className="h-5 w-5 text-primary mt-0.5" />
                                <div>
                                    <p className="font-medium text-primary">SPPG (Branch)</p>
                                    <Link href={`/branches/${school.branches.id}`} className="hover:underline">
                                        <p className="text-sm text-primary">{school.branches.name}</p>
                                    </Link>
                                </div>
                            </div>
                        )}
                        {school.address && (
                            <div className="flex items-start gap-3">
                                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Alamat</p>
                                    <p className="text-sm text-muted-foreground">{school.address}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {school.city}, {school.province}
                                    </p>
                                </div>
                            </div>
                        )}
                        {school.contact_phone && (
                            <div className="flex items-start gap-3">
                                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Telepon Kontak</p>
                                    <p className="text-sm text-muted-foreground">{school.contact_phone}</p>
                                    {school.contact_name && (
                                        <p className="text-sm text-muted-foreground">({school.contact_name})</p>
                                    )}
                                </div>
                            </div>
                        )}
                        {school.email && (
                            <div className="flex items-start gap-3">
                                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Email</p>
                                    <p className="text-sm text-muted-foreground">{school.email}</p>
                                </div>
                            </div>
                        )}
                        <div className="flex items-start gap-3">
                            <Users className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="font-medium">Siswa</p>
                                <p className="text-sm text-muted-foreground">{school.total_students || 0} Siswa</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Stats or Extra Info Placeholder */}
                <Card>
                    <CardHeader>
                        <CardTitle>Staf Pengelola</CardTitle>
                        <CardDescription>Pengguna yang terhubung dengan sekolah ini</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {schoolUsers && schoolUsers.length > 0 ? (
                            <div className="space-y-3">
                                {schoolUsers.map((su) => (
                                    <div key={su.id} className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold">
                                            {su.profiles?.full_name?.charAt(0) || "U"}
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium">{su.profiles?.full_name || su.profiles?.email}</p>
                                            <p className="text-xs text-muted-foreground capitalize">{su.role}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">Belum ada staf yang ditugaskan.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
