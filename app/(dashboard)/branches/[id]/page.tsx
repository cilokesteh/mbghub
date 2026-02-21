"use client"

import { useState, useEffect, use } from "react"
import { notFound, redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Building2, MapPin, Phone, Mail, ShoppingCart, Clock, Edit, School, Loader2 } from "lucide-react"
import Link from "next/link"
import { BackButton } from "@/components/ui/back-button"
import { getBranchDetails, type GetBranchDetailsResult, type BranchDetailsError } from "./actions"

export default function BranchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const [data, setData] = useState<GetBranchDetailsResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<BranchDetailsError | null>(null)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const result = await getBranchDetails(id)
        if ('error' in result) {
          setError(result)
        } else {
          setData(result)
        }
      } catch (err) {
        console.error("Failed to fetch branch details:", err)
        setError({ error: "Failed to fetch branch details", code: "SERVER_ERROR" })
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchData()
    }
  }, [id])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    if (error.code === 'NOT_FOUND') {
      notFound()
    } else if (error.code === 'UNAUTHORIZED') {
      redirect("/branches") // Or login, but usually this means restricted access to specific branch
    }
    return <div className="p-8 text-center text-red-500">Error: {error.error}</div>
  }

  if (!data) return null // Should be handled by loading or error states

  const { branch, schools, orderCount, requestCount, currentUserRole } = data

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {(currentUserRole === "branch") ? null : (
            <BackButton />
          )}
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
        {currentUserRole !== "organization" && (
          <Link href={`/branches/${id}/edit`}>
            <Button variant="outline">
              <Edit className="mr-2 h-4 w-4" />
              Ubah Cabang
            </Button>
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Sekolah</CardTitle>
            <School className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{schools?.length || 0}</div>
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

        {/* Schools List */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Daftar Sekolah</CardTitle>
              <CardDescription>Sekolah yang terdaftar di cabang ini</CardDescription>
            </div>
            <Link href="/schools">
              <Button variant="ghost" size="sm">Lihat Semua</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {schools && schools.length > 0 ? (
              <div className="space-y-3">
                {schools.map((school) => (
                  <div key={school.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <School className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{school.name}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                          {[school.education_type, school.subdistrict, school.city].filter(Boolean).join(" • ")}
                        </p>
                      </div>
                    </div>
                    <Badge variant={school.status === 'A' ? "default" : "secondary"}>
                      {school.education_type || "Sekolah"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <School className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Tidak ada sekolah yang terdaftar</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
