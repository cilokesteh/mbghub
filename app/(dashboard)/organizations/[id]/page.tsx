"use client"

import { useState, useEffect, use, useCallback } from "react"
import { notFound, redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, Building2, MapPin, Phone, Mail, Users, Edit, Loader2 } from "lucide-react"
import Link from "next/link"
import { BackButton } from "@/components/ui/back-button"
import { getOrganizationDetails, getUnlinkedBranches, type GetOrganizationDetailsResult, type OrganizationDetailsError } from "./actions"
import { LinkBranchDialog } from "./link-branch-dialog"
import { UnlinkBranchDialog } from "./unlink-branch-dialog"
import type { Branch } from "@/lib/types/database"

export default function OrganizationDetailPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const [data, setData] = useState<GetOrganizationDetailsResult | null>(null)
    const [unlinkedBranches, setUnlinkedBranches] = useState<Branch[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<OrganizationDetailsError | null>(null)

    const fetchData = useCallback(async () => {
        if (!id) return;
        setLoading(true)
        try {
            const [orgResult, branchesResult] = await Promise.all([
                getOrganizationDetails(id),
                getUnlinkedBranches()
            ])

            if ('error' in orgResult && orgResult.error) {
                setError(orgResult as OrganizationDetailsError)
            } else {
                setData(orgResult as GetOrganizationDetailsResult)
            }

            if (branchesResult.data) {
                setUnlinkedBranches(branchesResult.data)
            }

        } catch (err) {
            console.error("Failed to fetch organization details:", err)
            setError({ error: "Failed to fetch organization details", code: "NOT_FOUND" }) // Default to NOT_FOUND for safety, or SERVER_ERROR
        } finally {
            setLoading(false)
        }
    }, [id])

    useEffect(() => {
        fetchData()
    }, [fetchData])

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
                {(currentUserRole === "admin" || currentUserRole === "organization") && (
                    <Link href={`/organizations/${id}/edit`}>
                        <Button variant="outline">
                            <Edit className="mr-2 h-4 w-4" />
                            Ubah Yayasan
                        </Button>
                    </Link>
                )}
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
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <div className="space-y-1">
                            <CardTitle>Daftar SPPG (Branches)</CardTitle>
                            <CardDescription>Lokasi (SPPG) yang bernaung di bawah yayasan ini</CardDescription>
                        </div>
                        {(currentUserRole === "admin" || currentUserRole === "organization") && (
                            <LinkBranchDialog organizationId={organization.id} unlinkedBranches={unlinkedBranches} onSuccess={fetchData} />
                        )}
                    </CardHeader>
                    <CardContent>
                        {branches && branches.length > 0 ? (
                            <div className="space-y-3">
                                {branches.map((branch) => (
                                    <div key={branch.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted transition-colors group">
                                        <Link href={`/branches/${branch.id}`} className="flex items-center gap-3 flex-1">
                                            <Building2 className="h-8 w-8 text-primary/40 group-hover:text-primary/60 transition-colors" />
                                            <div>
                                                <p className="font-medium group-hover:text-primary transition-colors">{branch.name}</p>
                                                <p className="text-xs text-muted-foreground">{branch.city}</p>
                                            </div>
                                        </Link>
                                        {(currentUserRole === "admin" || currentUserRole === "organization") && (
                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <UnlinkBranchDialog branchId={branch.id} branchName={branch.name} onSuccess={fetchData} />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6">
                                <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                                <p className="text-sm text-muted-foreground">Belum ada SPPG yang terhubung</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
