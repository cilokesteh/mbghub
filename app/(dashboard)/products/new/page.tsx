"use client"

import { useState, useActionState } from "react"
import { useFormStatus } from "react-dom"
// import { useRouter } from "next/navigation" // No longer needed for logic, but might be used for linking (though Link is better)
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { ArrowLeft, Loader2, Thermometer } from "lucide-react"
import Link from "next/link"
import { createProduct } from "./actions"

const categories = ["Protein", "Seafood", "Sayuran", "Bumbu", "Staples", "Dairy", "Fruits", "Beverages", "Other"]

const units = ["kg", "gram", "piece", "ikat", "butir", "liter", "ml", "pack", "box"]

export default function NewProductPage() {
  // const router = useRouter()
  // const [isLoading, setIsLoading] = useState(false) // Handled by useFormStatus
  // const [error, setError] = useState<string | null>(null) // Handled by useActionState
  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    description: "",
    category: "",
    unit: "kg",
    perishability_score: 5,
  })

  // Hook for server action
  const [state, formAction] = useActionState(createProduct, null)

  const getPerishabilityLabel = (score: number) => {
    if (score >= 8) return "Tinggi - Sangat mudah rusak, butuh pengiriman cepat"
    if (score >= 5) return "Sedang - Daya tahan sedang"
    return "Rendah - Daya tahan lama"
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/products">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tambah Produk Baru</h1>
          <p className="text-muted-foreground">Tambahkan produk baru ke katalog Anda</p>
        </div>
      </div>

      <form action={formAction}>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Informasi Produk</CardTitle>
              <CardDescription>Detail dasar produk</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nama Produk *</Label>
                <Input
                  id="name"
                  name="name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="misal: Ayam Potong Segar"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="sku">SKU</Label>
                <Input
                  id="sku"
                  name="sku"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                  placeholder="misal: CHKN-001"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Deskripsi</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Deskripsi produk"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="category">Kategori</Label>
                  <Select
                    value={formData.category} // Controlled for UI state only
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="category" value={formData.category} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="unit">Satuan *</Label>
                  <Select
                    value={formData.unit}
                    onValueChange={(value) => setFormData({ ...formData, unit: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih satuan" />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((unit) => (
                        <SelectItem key={unit} value={unit}>
                          {unit}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="unit" value={formData.unit} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Perishability */}
          <Card>
            <CardHeader>
              <CardTitle>Pengaturan Ketahanan</CardTitle>
              <CardDescription>Seberapa cepat produk ini rusak</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
                <Thermometer className="h-8 w-8 text-warning" />
                <div>
                  <p className="font-medium">Skor Ketahanan: {formData.perishability_score}/10</p>
                  <p className="text-sm text-muted-foreground">{getPerishabilityLabel(formData.perishability_score)}</p>
                </div>
              </div>
              <div className="space-y-4">
                <Label>Sesuaikan Skor</Label>
                <Slider
                  value={[formData.perishability_score]}
                  onValueChange={(value) => setFormData({ ...formData, perishability_score: value[0] })}
                  min={1}
                  max={10}
                  step={1}
                  className="w-full"
                />
                <input type="hidden" name="perishability_score" value={formData.perishability_score} />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1 - Tahan lama</span>
                  <span>10 - Sangat mudah rusak</span>
                </div>
              </div>
              <div className="rounded-lg border border-border p-3 bg-muted/50">
                <p className="text-sm text-muted-foreground">
                  <strong>Tips:</strong> Skor ketahanan yang lebih tinggi akan memprioritaskan pemasok terdekat dan waktu pengiriman yang lebih cepat dalam rekomendasi.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {state?.error && <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</div>}

        <div className="mt-6 flex items-center gap-4">
          <SubmitButton />
          <Link href="/products">
            <Button type="button" variant="outline">
              Batal
            </Button>
          </Link>
        </div>
      </form>
    </div>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Membuat...
        </>
      ) : (
        "Buat Produk"
      )}
    </Button>
  )
}
