"use client"

import { useEffect, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    ArrowLeft,
    Edit,
    Package,
    Store,
    DollarSign,
    Box,
    Thermometer,
    Clock,
    Truck,
    Loader2
} from "lucide-react"
import Link from "next/link"
import { SupplierTable } from "./supplier-table"
import { getProductDetails } from "./actions"

export default function ProductDetailPage() {
    const params = useParams()
    const searchParams = useSearchParams()
    const id = typeof params.id === "string" ? params.id : Array.isArray(params.id) ? params.id[0] : undefined
    const purchaseItemId = searchParams.get("purchaseItemId") ?? undefined

    const [product, setProduct] = useState<any>(null)
    const [supplierProducts, setSupplierProducts] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const getPerishabilityColor = (score: number | null) => {
        if (!score) return "bg-muted text-muted-foreground"
        if (score >= 8) return "bg-destructive/10 text-destructive"
        if (score >= 5) return "bg-warning/10 text-warning"
        return "bg-success/10 text-success"
    }

    useEffect(() => {
        if (!id) return

        async function fetchData() {
            setLoading(true)
            try {
                const result = await getProductDetails(id!)
                if (result.error) {
                    setError(result.error)
                } else {
                    setProduct(result.product)
                    setSupplierProducts(result.supplierProducts)
                }
            } catch (err) {
                setError("Failed to fetch product details")
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [id])

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (error || !product) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground mb-4">{error || "Produk tidak ditemukan"}</p>
                <Button asChild>
                    <Link href="/products">Kembali ke Produk</Link>
                </Button>
            </div>
        )
    }

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            minimumFractionDigits: 0,
        }).format(amount)
    }

    // Calculate stats
    const supplierCount = supplierProducts?.length || 0
    const prices = supplierProducts?.map((sp) => sp.price) || []
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0
    const avgPrice = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0

    // Calculate average lead time
    const leadTimes = supplierProducts?.map((sp) => sp.lead_time_hours) || []
    const avgLeadTime = leadTimes.length > 0
        ? Math.round(leadTimes.reduce((a, b) => a + b, 0) / leadTimes.length)
        : 0

    const getPerishabilityLabel = (score: number | null) => {
        if (!score) return "N/A"
        if (score >= 8) return "Tinggi"
        if (score >= 5) return "Sedang"
        return "Rendah"
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href="/products">
                        <Button variant="ghost" size="icon">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-foreground">{product.name}</h1>
                            <Badge variant={product.is_active ? "default" : "secondary"}>
                                {product.is_active ? "Aktif" : "Tidak Aktif"}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground">
                            SKU: {product.sku || "N/A"} • {product.category}
                        </p>
                    </div>
                </div>
                <Link href={`/products/${id}/edit`}>
                    <Button variant="outline">
                        <Edit className="mr-2 h-4 w-4" />
                        Ubah Produk
                    </Button>
                </Link>
            </div>

            {/* Performance Stats */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Pemasok</CardTitle>
                        <Store className="h-5 w-5 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{supplierCount}</div>
                        <p className="text-xs text-muted-foreground">sumber tersedia</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Harga Terbaik</CardTitle>
                        <DollarSign className="h-5 w-5 text-success" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{formatCurrency(minPrice)}</div>
                        <p className="text-xs text-muted-foreground">
                            Rata-rata: {formatCurrency(avgPrice)}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Rata-rata Lead Time</CardTitle>
                        <Clock className="h-5 w-5 text-warning" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{avgLeadTime} Jam</div>
                        <p className="text-xs text-muted-foreground">waktu tunggu</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Ketahanan</CardTitle>
                        <Thermometer className="h-5 w-5 text-destructive" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{getPerishabilityLabel(product.perishability_score)}</div>
                        <p className="text-xs text-muted-foreground">
                            Skor: {product.perishability_score}/10
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Product Details */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Box className="h-4 w-4" />
                            Deskripsi
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            {product.description || "Tidak ada deskripsi"}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Box className="h-4 w-4" />
                            Ketahanan
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-2">
                            <Thermometer className="h-4 w-4 text-muted-foreground" />
                            <Badge className={getPerishabilityColor(product.perishability_score)}>
                                {getPerishabilityLabel(product.perishability_score)}
                                {product.perishability_score && ` (${product.perishability_score}/10)`}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Box className="h-4 w-4" />
                            Kategori
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Badge variant="secondary">{product.category || "N/A"}</Badge>
                    </CardContent>
                </Card>
            </div>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Daftar Pemasok</CardTitle>
                        <CardDescription>Pemasok yang menyediakan item ini</CardDescription>
                    </div>
                </CardHeader>
                <CardContent>
                    {supplierProducts && supplierProducts.length > 0 ? (
                        <SupplierTable supplierProducts={supplierProducts} purchaseItemId={purchaseItemId} />
                    ) : (
                        <div className="text-center py-6">
                            <Truck className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">Belum ada pemasok untuk produk ini</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
