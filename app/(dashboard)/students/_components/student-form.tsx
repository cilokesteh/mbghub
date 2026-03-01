"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Student } from "@/lib/types/database"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

interface StudentFormProps {
    initialData?: Student
    onSubmit: (data: Partial<Student>) => Promise<{ success?: boolean; error?: string }>
}

export function StudentForm({ initialData, onSubmit }: StudentFormProps) {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [formData, setFormData] = useState<Partial<Student>>({
        nisn: initialData?.nisn || "",
        name: initialData?.name || "",
        class: initialData?.class || "",
        gender: initialData?.gender || "",
        food_allergies: initialData?.food_allergies || "",
        information: initialData?.information || "",
    })

    const handleChange = (field: keyof Student, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)

        try {
            const res = await onSubmit(formData)
            if (res.error) {
                toast.error(res.error)
            } else {
                toast.success(initialData ? "Student updated successfully" : "Student created successfully")
                if (!initialData) {
                    router.push("/students")
                } else {
                    router.push(`/students/${initialData.id}`)
                }
            }
        } catch (error: any) {
            toast.error(error.message || "An error occurred")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="nisn">NISN</Label>
                    <Input id="nisn" value={formData.nisn || ""} onChange={e => handleChange("nisn", e.target.value)} placeholder="0012345678" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="name">Full Name <span className="text-red-500">*</span></Label>
                    <Input id="name" required value={formData.name || ""} onChange={e => handleChange("name", e.target.value)} placeholder="John Doe" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="class">Class</Label>
                    <Input id="class" value={formData.class || ""} onChange={e => handleChange("class", e.target.value)} placeholder="X Science 1" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Select value={formData.gender || ""} onValueChange={(val) => handleChange("gender", val)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select Gender" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="food_allergies">Food Allergies</Label>
                <Input id="food_allergies" value={formData.food_allergies || ""} onChange={e => handleChange("food_allergies", e.target.value)} placeholder="E.g. Peanuts, Seafood" />
            </div>

            <div className="space-y-2">
                <Label htmlFor="information">Additional Information</Label>
                <Textarea id="information" value={formData.information || ""} onChange={e => handleChange("information", e.target.value)} placeholder="Any other relevant details about the student." />
            </div>

            <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {initialData ? "Save Changes" : "Create Student"}
                </Button>
            </div>
        </form>
    )
}
