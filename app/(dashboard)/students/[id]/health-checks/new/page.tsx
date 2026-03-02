"use client"

import { use } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { HealthCheckForm } from "../../../_components/health-check-form"
import { createStudentHealthCheck } from "./actions"

export default function NewHealthCheckPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params)

    return (
        <div className="flex flex-col gap-6 max-w-2xl mx-auto">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Catat Pemeriksaan Kesehatan</h1>
                <p className="text-muted-foreground">Tambahkan catatan pemeriksaan kesehatan bulanan baru untuk siswa.</p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Detail Pemeriksaan Kesehatan</CardTitle>
                    <CardDescription>Isi indikator dan pengukuran medis.</CardDescription>
                </CardHeader>
                <CardContent>
                    <HealthCheckForm studentId={resolvedParams.id} onSubmit={createStudentHealthCheck} />
                </CardContent>
            </Card>
        </div>
    )
}
