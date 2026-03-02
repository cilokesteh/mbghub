"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StudentForm } from "../_components/student-form"
import { createStudent } from "./actions"

export default function NewStudentPage() {
    return (
        <div className="flex flex-col gap-6 max-w-2xl mx-auto">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Tambah Siswa Baru</h1>
                <p className="text-muted-foreground">Daftarkan siswa baru ke sekolah Anda.</p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Detail Siswa</CardTitle>
                    <CardDescription>Isi informasi yang diperlukan untuk menambahkan siswa.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StudentForm onSubmit={createStudent} />
                </CardContent>
            </Card>
        </div>
    )
}
