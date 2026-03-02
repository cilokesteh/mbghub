"use client"

import { useEffect, useState, use } from "react"
import { getStudentById } from "../actions"
import { updateStudent } from "./actions"
import { Student } from "@/lib/types/database"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StudentForm } from "../../_components/student-form"
import { Loader2 } from "lucide-react"

export default function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params)
    const [student, setStudent] = useState<Student | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchStudent() {
            setLoading(true)
            const data = await getStudentById(resolvedParams.id)
            if (data) setStudent(data as Student)
            setLoading(false)
        }
        fetchStudent()
    }, [resolvedParams.id])

    const handleSubmit = async (formData: Partial<Student>) => {
        return await updateStudent(resolvedParams.id, formData)
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (!student) {
        return <div>Siswa tidak ditemukan</div>
    }

    return (
        <div className="flex flex-col gap-6 max-w-2xl mx-auto">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Edit Siswa</h1>
                <p className="text-muted-foreground">Perbarui informasi siswa.</p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Detail Siswa</CardTitle>
                    <CardDescription>Perbarui kolom di bawah ini untuk mengubah data siswa.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StudentForm initialData={student} onSubmit={handleSubmit} />
                </CardContent>
            </Card>
        </div>
    )
}
