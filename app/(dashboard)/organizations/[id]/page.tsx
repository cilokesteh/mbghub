"use client"

import { useState, useEffect, use } from "react"
import { notFound, redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, Building2, MapPin, Phone, Mail, Users, Edit, Loader2 } from "lucide-react"
import Link from "next/link"
import { BackButton } from "@/components/ui/back-button"
import { getOrganizationDetails, type GetOrganizationDetailsResult, type OrganizationDetailsError } from "./actions"

export default function OrganizationDetailPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const [data, setData] = useState<GetOrganizationDetailsResult | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<OrganizationDetailsError | null>(null)

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            try {
                const result = await getOrganizationDetails(id)
                if ('error' in result) {
                    setError(result)
                } else {
                    setData(result)
                }
            } catch (err) {
                console.error("Failed to fetch organization details:", err)
                setError({ error: "Failed to fetch organization details", code: "NOT_FOUND" }) // Default to NOT_FOUND for safety, or SERVER_ERROR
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
            redirect("/login")
        }
        return <div className="p-8 text-center text-red-500">Error: {error.error}</div>
    }

    if (!data) return null

    const { organization, branches, currentUserRole } = data

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    {(currentUserRole === "organization") ? null : (
                        <BackButton />
                    )}
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-foreground">{organization.name}</h1>
                            <Badge variant={organization.is_active ? "default" : "secondary"}>
                                {organization.is_active ? "Aktif" : "Tidak Aktif"}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground">
                            {organization.city}, {organization.province}
                        </p>
                    </div>
                </div>
                <Link href={`/organizations/${id}/edit`}>
                    <Button variant="outline">
                        <Edit className="mr-2 h-4 w-4" />
                        Ubah Yayasan
                    </Button>
                </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Organization Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>Detail Yayasan</CardTitle>
                        <CardDescription>Informasi lokasi dan kontak</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-start gap-3">
                            <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="font-medium">{organization.name}</p>
                                <p className="text-sm text-muted-foreground">{organization.country}</p>
                            </div>
                        </div>
                        {organization.address && (
                            <div className="flex items-start gap-3">
                                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Alamat</p>
                                    <p className="text-sm text-muted-foreground">{organization.address}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {organization.city}, {organization.province}
                                    </p>
                                </div>
                            </div>
                        )}
                        {organization.contact_phone && (
                            <div className="flex items-start gap-3">
                                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Telepon Kontak</p>
                                    <p className="text-sm text-muted-foreground">{organization.contact_phone}</p>
                                    {organization.contact_name && (
                                        <p className="text-sm text-muted-foreground">({organization.contact_name})</p>
                                    )}
                                </div>
                            </div>
                        )}
                        {organization.email && (
                            <div className="flex items-start gap-3">
                                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Email</p>
                                    <p className="text-sm text-muted-foreground">{organization.email}</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Linked Branches (SPPG) */}
                <Card>
                    <CardHeader>
                        <CardTitle>Daftar SPPG (Branches)</CardTitle>
                        <CardDescription>Lokasi (SPPG) yang bernaung di bawah yayasan ini</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {branches && branches.length > 0 ? (
                            <div className="space-y-3">
                                {branches.map((branch) => (
                                    <Link key={branch.id} href={`/branches/${branch.id}`}>
                                        <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted transition-colors">
                                            <div className="flex items-center gap-3">
                                                <Building2 className="h-8 w-8 text-primary/40" />
                                                <div>
                                                    <p className="font-medium">{branch.name}</p>
                                                    <p className="text-xs text-muted-foreground">{branch.city}</p>
                                                </div>
                                            </div>
                                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6">
                                <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                                <p className="text-sm text-muted-foreground">Belum ada SPPG yang terhubung</p>
                                <Link href="/branches/new">
                                    <Button variant="link" size="sm">
                                        Tambah SPPG Baru
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
