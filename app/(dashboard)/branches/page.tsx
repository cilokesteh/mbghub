import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Building2, Plus, MapPin, Phone, Mail, Users } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"

export default async function BranchesPage({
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
  let organizationId = null

  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role === "organization") {
      const { data: orgUser } = await supabase
        .from("organization_users")
        .select("organization_id")
        .eq("user_id", user.id)
        .single()
      organizationId = orgUser?.organization_id
    }
  }

  // Fetch branches with pagination
  let query = supabase
    .from("branches")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(start, end)

  if (organizationId) {
    query = query.eq("organization_id", organizationId)
  }

  const { data: branches, count } = await query

  const totalPages = count ? Math.ceil(count / pageSize) : 1

  // Get user counts per branch
  // Note: Optimally we should only fetch for displayed branches, but keeping simple logic for now
  const { data: userCounts } = await supabase.from("profiles").select("branch_id")

  const branchUserCounts =
    userCounts?.reduce(
      (acc, profile) => {
        if (profile.branch_id) {
          acc[profile.branch_id] = (acc[profile.branch_id] || 0) + 1
        }
        return acc
      },
      {} as Record<string, number>,
    ) || {}

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">SPPG</h1>
          <p className="text-muted-foreground">Kelola lokasi restoran dan detailnya</p>
        </div>
        <Link href="/branches/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Tambah SPPG
          </Button>
        </Link>
      </div>

      {branches && branches.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {branches.map((branch) => (
              <Link key={branch.id} href={`/branches/${branch.id}`}>
                <Card className="hover:bg-card/80 transition-colors cursor-pointer h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <Building2 className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{branch.name}</CardTitle>
                          <CardDescription>
                            {branch.city}, {branch.province}
                          </CardDescription>
                        </div>
                      </div>
                      <Badge variant={branch.is_active ? "default" : "secondary"}>
                        {branch.is_active ? "Aktif" : "Tidak Aktif"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {branch.address && (
                      <div className="flex items-start gap-2 text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>{branch.address}</span>
                      </div>
                    )}
                    {branch.phone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="h-4 w-4 shrink-0" />
                        <span>{branch.phone}</span>
                      </div>
                    )}
                    {branch.email && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Mail className="h-4 w-4 shrink-0" />
                        <span>{branch.email}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2 border-t border-border">
                      <Users className="h-4 w-4 shrink-0" />
                      <span>{branchUserCounts[branch.id] || 0} staf</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <Pagination currentPage={page} totalPages={totalPages} baseUrl="/branches" />
          )}
        </>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Belum ada SPPG</h3>
            <p className="text-muted-foreground text-center mb-4">Mulai dengan menambahkan lokasi SPPG pertama Anda</p>
            <Link href="/branches/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Tambah SPPG
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

