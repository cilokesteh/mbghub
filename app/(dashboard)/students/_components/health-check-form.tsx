"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { StudentHealthCheck } from "@/lib/types/database"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

interface HealthCheckFormProps {
    studentId: string
    initialData?: StudentHealthCheck
    onSubmit: (studentId: string, data: Partial<StudentHealthCheck>) => Promise<{ success?: boolean; error?: string }>
}

export function HealthCheckForm({ studentId, initialData, onSubmit }: HealthCheckFormProps) {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [formData, setFormData] = useState<Partial<StudentHealthCheck>>({
        check_date: initialData?.check_date ? new Date(initialData.check_date).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
        height_cm: initialData?.height_cm || undefined,
        weight_kg: initialData?.weight_kg || undefined,
        snellen_chart_m: initialData?.snellen_chart_m || "",
        blood_pressure: initialData?.blood_pressure || "",
        smoking: initialData?.smoking || false,
        blood_sugar: initialData?.blood_sugar || undefined,
        tuberculosis: initialData?.tuberculosis || false,
        hepatitis: initialData?.hepatitis || false,
    })

    const handleChange = (field: keyof StudentHealthCheck, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)

        try {
            const res = await onSubmit(studentId, {
                ...formData,
                check_date: new Date(formData.check_date || new Date()).toISOString()
            })
            if (res.error) {
                toast.error(res.error)
            } else {
                toast.success(initialData ? "Pemeriksaan kesehatan berhasil diperbarui" : "Pemeriksaan kesehatan berhasil dicatat")
                router.push(`/students/${studentId}`)
            }
        } catch (error: any) {
            toast.error(error.message || "Terjadi kesalahan")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="check_date">Tanggal & Waktu Pemeriksaan <span className="text-red-500">*</span></Label>
                    <Input id="check_date" type="datetime-local" required value={formData.check_date || ""} onChange={e => handleChange("check_date", e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="height_cm">Tinggi (cm)</Label>
                    <Input id="height_cm" type="number" step="0.1" value={formData.height_cm || ""} onChange={e => handleChange("height_cm", parseFloat(e.target.value))} placeholder="165" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="weight_kg">Berat (kg)</Label>
                    <Input id="weight_kg" type="number" step="0.1" value={formData.weight_kg || ""} onChange={e => handleChange("weight_kg", parseFloat(e.target.value))} placeholder="55.5" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="snellen_chart_m">Bagan Snellen (mis. 6/6)</Label>
                    <Input id="snellen_chart_m" value={formData.snellen_chart_m || ""} onChange={e => handleChange("snellen_chart_m", e.target.value)} placeholder="6/6" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="blood_pressure">Tekanan Darah (mmHg)</Label>
                    <Input id="blood_pressure" value={formData.blood_pressure || ""} onChange={e => handleChange("blood_pressure", e.target.value)} placeholder="120/80" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="blood_sugar">Gula Darah (mg/dL)</Label>
                    <Input id="blood_sugar" type="number" step="0.1" value={formData.blood_sugar || ""} onChange={e => handleChange("blood_sugar", parseFloat(e.target.value))} placeholder="90" />
                </div>
            </div>

            <div className="flex flex-col gap-4 border p-4 rounded-md">
                <h3 className="font-semibold text-sm text-muted-foreground">Kondisi Kesehatan Tambahan</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="flex items-center space-x-2">
                        <Switch id="smoking" checked={formData.smoking || false} onCheckedChange={(val) => handleChange("smoking", val)} />
                        <Label htmlFor="smoking">Merokok</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Switch id="tuberculosis" checked={formData.tuberculosis || false} onCheckedChange={(val) => handleChange("tuberculosis", val)} />
                        <Label htmlFor="tuberculosis">TBC</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Switch id="hepatitis" checked={formData.hepatitis || false} onCheckedChange={(val) => handleChange("hepatitis", val)} />
                        <Label htmlFor="hepatitis">Hepatitis</Label>
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
                    Batal
                </Button>
                <Button type="submit" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {initialData ? "Simpan Perubahan" : "Catat Pemeriksaan Kesehatan"}
                </Button>
            </div>
        </form>
    )
}
