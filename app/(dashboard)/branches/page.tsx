"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Building2, Plus, MapPin, Phone, Mail, Users, Loader2 } from "lucide-react"
import Link from "next/link"
import { Pagination } from "@/components/ui/pagination"
import { getBranches, type GetBranchesResult } from "./actions"

export default function BranchesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const resolvedParams = use(searchParams)
  // Ensure page is at least 1
  const page = Math.max(1, Number(resolvedParams?.page) || 1)
  const pageSize = 9

  const [data, setData] = useState<GetBranchesResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const result = await getBranches(page, pageSize)
        setData(result)
      } catch (error) {
        console.error("Failed to fetch branches:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [page])

  const branches = data?.branches || []
  const count = data?.count || 0
  const branchUserCounts = data?.userCounts || {}
  const totalPages = count ? Math.ceil(count / pageSize) : 1
  const currentUserRole = data?.currentUserRole

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">SPPG</h1>
          <p className="text-muted-foreground">Kelola lokasi restoran dan detailnya</p>
        </div>
        {currentUserRole !== "organization" && (
          <Link href="/branches/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Tambah SPPG
            </Button>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : branches && branches.length > 0 ? (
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
            {currentUserRole !== "organization" && (
              <Link href="/branches/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah SPPG
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
