"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StudentForm } from "../_components/student-form"
import { createStudent } from "./actions"

export default function NewStudentPage() {
    return (
        <div className="flex flex-col gap-6 max-w-2xl mx-auto">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Add New Student</h1>
                <p className="text-muted-foreground">Register a new student to your school.</p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Student Details</CardTitle>
                    <CardDescription>Fill in the required information to add a student.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StudentForm onSubmit={createStudent} />
                </CardContent>
            </Card>
        </div>
    )
}
