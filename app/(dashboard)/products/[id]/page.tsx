import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
    ArrowLeft,
    Edit,
    Package,
    TrendingUp,
    Store,
    DollarSign,
    Box,
    Thermometer,
    Clock,
    Truck,
} from "lucide-react"
import Link from "next/link"

export default async function ProductDetailPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const supabase = await createClient()

    // Fetch product details
    const { data: product } = await supabase.from("products").select("*").eq("id", id).single()

    if (!product) {
        notFound()
    }

    // Fetch suppliers who provide this product
    const { data: supplierProducts } = await supabase
        .from("supplier_products")
        .select(`
            *,
            supplier:suppliers(*)
        `)
        .eq("product_id", id)
        .order("price", { ascending: true })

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
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0
    const avgPrice = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0

    // Calculate average lead time
    const leadTimes = supplierProducts?.map((sp) => sp.lead_time_hours) || []
    const avgLeadTime = leadTimes.length > 0
        ? Math.round(leadTimes.reduce((a, b) => a + b, 0) / leadTimes.length)
        : 0

    const getPerishabilityColor = (score: number | null) => {
        if (!score) return "bg-muted text-muted-foreground"
        if (score >= 8) return "bg-destructive/10 text-destructive"
        if (score >= 5) return "bg-warning/10 text-warning"
        return "bg-success/10 text-success"
    }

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

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Product Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>Informasi Produk</CardTitle>
                        <CardDescription>Detail spesifikasi dan penyimpanan</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-start gap-3">
                            <Box className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="font-medium">Deskripsi</p>
                                <p className="text-sm text-muted-foreground">
                                    {product.description || "Tidak ada deskripsi"}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <Package className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="font-medium">Unit Satuan</p>
                                <p className="text-sm text-muted-foreground">{product.unit}</p>
                            </div>
                        </div>
                        {product.storage_instructions && (
                            <div className="flex items-start gap-3">
                                <Thermometer className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="font-medium">Instruksi Penyimpanan</p>
                                    <p className="text-sm text-muted-foreground">{product.storage_instructions}</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Suppliers List */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Daftar Pemasok</CardTitle>
                            <CardDescription>Pemasok yang menyediakan item ini</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {supplierProducts && supplierProducts.length > 0 ? (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Pemasok</TableHead>
                                        <TableHead>Harga</TableHead>
                                        <TableHead>Lead Time</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="w-[50px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {supplierProducts.map((sp) => (
                                        <TableRow key={sp.id}>
                                            <TableCell>
                                                <Link href={`/suppliers/${sp.supplier?.id}`} className="hover:underline">
                                                    <div>
                                                        <p className="font-medium">{sp.supplier?.name}</p>
                                                        <p className="text-xs text-muted-foreground">{sp.supplier?.city}</p>
                                                    </div>
                                                </Link>
                                            </TableCell>
                                            <TableCell>
                                                {formatCurrency(sp.price)}
                                            </TableCell>
                                            <TableCell>{sp.lead_time_hours}h</TableCell>
                                            <TableCell>
                                                <Badge variant={sp.available ? "default" : "secondary"}>
                                                    {sp.available ? "Tersedia" : "Tidak"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Link href={`/suppliers/${sp.supplier?.id}`}>
                                                    <Button variant="ghost" size="icon">
                                                        <ArrowLeft className="h-4 w-4 rotate-180" />
                                                    </Button>
                                                </Link>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <div className="text-center py-6">
                                <Truck className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                                <p className="text-sm text-muted-foreground">Belum ada pemasok untuk produk ini</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
