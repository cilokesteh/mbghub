import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Building2, MapPin, Phone, Mail, Users, ShoppingCart, Clock, Edit } from "lucide-react"
import Link from "next/link"

export default async function BranchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: branch } = await supabase.from("branches").select("*").eq("id", id).single()

  if (!branch) {
    notFound()
  }

  // Ownership check
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role === "organization") {
      const { data: orgUser } = await supabase
        .from("organization_users")
        .select("organization_id")
        .eq("user_id", user.id)
        .single()

      if (branch.organization_id !== orgUser?.organization_id) {
        // Redirect to list if trying to access another organization's branch
        const { redirect } = await import("next/navigation")
        redirect("/branches")
      }
    }
  }

  // Fetch related data
  const [{ data: staffMembers }, { count: orderCount }, { count: requestCount }] = await Promise.all([
    supabase.from("profiles").select("*").eq("branch_id", id),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("branch_id", id),
    supabase.from("purchase_requests").select("*", { count: "exact", head: true }).eq("branch_id", id),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/branches">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">{branch.name}</h1>
              <Badge variant={branch.is_active ? "default" : "secondary"}>
                {branch.is_active ? "Aktif" : "Tidak Aktif"}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {branch.city}, {branch.province}
            </p>
          </div>
        </div>
        <Link href={`/branches/${id}/edit`}>
          <Button variant="outline">
            <Edit className="mr-2 h-4 w-4" />
            Ubah Cabang
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Anggota Staf</CardTitle>
            <Users className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{staffMembers?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Pesanan</CardTitle>
            <ShoppingCart className="h-5 w-5 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{orderCount || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Permintaan Pembelian</CardTitle>
            <Clock className="h-5 w-5 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{requestCount || 0}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Branch Details */}
        <Card>
          <CardHeader>
            <CardTitle>Detail Cabang</CardTitle>
            <CardDescription>Informasi lokasi dan kontak</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium">{branch.name}</p>
                <p className="text-sm text-muted-foreground">{branch.country}</p>
              </div>
            </div>
            {branch.address && (
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Alamat</p>
                  <p className="text-sm text-muted-foreground">{branch.address}</p>
                  <p className="text-sm text-muted-foreground">
                    {branch.city}, {branch.province}
                  </p>
                </div>
              </div>
            )}
            {branch.phone && (
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Telepon</p>
                  <p className="text-sm text-muted-foreground">{branch.phone}</p>
                </div>
              </div>
            )}
            {branch.email && (
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Email</p>
                  <p className="text-sm text-muted-foreground">{branch.email}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Staff Members */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Anggota Staf</CardTitle>
              <CardDescription>Orang yang ditugaskan ke cabang ini</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {staffMembers && staffMembers.length > 0 ? (
              <div className="space-y-3">
                {staffMembers.map((staff) => (
                  <div key={staff.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                        {staff.full_name?.charAt(0) || staff.email.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{staff.full_name || "Tanpa Nama"}</p>
                        <p className="text-xs text-muted-foreground">{staff.email}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {staff.role.replace("_", " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <Users className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Tidak ada staf yang ditugaskan</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

