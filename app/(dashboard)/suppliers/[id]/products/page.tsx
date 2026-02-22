"use client"

import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Edit, Package, Loader2, BarChart3, Clock, CheckCircle, Search } from "lucide-react"
import Link from "next/link"
import { AddProductDialog } from "./add-product-dialog"
import { DeleteProductDialog } from "./delete-product-dialog"
import { getSupplierProductsPageData, getSupplierProductsStats } from "./actions"
import { Pagination } from "@/components/ui/pagination"
import { Input } from "@/components/ui/input"

export default function SupplierProductsPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>
    searchParams: Promise<{ page?: string }>
}) {
    const router = useRouter()
    const { id } = use(params)
    const resolvedParams = use(searchParams)
    const page = Math.max(1, Number(resolvedParams?.page) || 1)
    const limit = 10

    const [supplier, setSupplier] = useState<any>(null)
    const [supplierProducts, setSupplierProducts] = useState<any[]>([])
    const [productsCount, setProductsCount] = useState(0)
    const [availableProducts, setAvailableProducts] = useState<any[]>([])
    const [stats, setStats] = useState({ totalProducts: 0, totalCategories: 0, avgPrice: 0, avgLeadTime: 0 })
    const [userRole, setUserRole] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState("")

    useEffect(() => {
        async function fetchData() {
            setLoading(true)
            const [result, statsResult] = await Promise.all([
                getSupplierProductsPageData(id, page, limit),
                getSupplierProductsStats(id)
            ])

            if (result.error) {
                setError(result.error)
            } else {
                setSupplier(result.supplier)
                setSupplierProducts(result.supplierProducts || [])
                setProductsCount(result.productsCount || 0)
                setAvailableProducts(result.availableProducts || [])
                setUserRole(result.userRole || null)
                setStats(statsResult)
            }
            setLoading(false)
        }
        fetchData()
    }, [id, page, limit])

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            minimumFractionDigits: 0,
        }).format(amount)
    }

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (error || !supplier) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <p className="text-destructive mb-4 text-lg font-medium">{error || "Pemasok tidak ditemukan"}</p>
                <Button variant="outline" onClick={() => router.back()}>
                    Kembali
                </Button>
            </div>
        )
    }

    const totalPages = productsCount ? Math.ceil(productsCount / limit) : 1

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    {userRole === "admin" && (
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    )}
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Kelola Produk Pemasok</h1>
                        <p className="text-muted-foreground">
                            {supplier.name} - {supplier.city}
                        </p>
                    </div>
                </div>
                {(userRole === "admin" || userRole === "supplier") && (
                    <AddProductDialog supplierId={id} availableProducts={availableProducts} />
                )}
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Produk</CardTitle>
                        <Package className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalProducts}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Kategori Produk</CardTitle>
                        <BarChart3 className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalCategories}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Rata-rata Harga</CardTitle>
                        <CheckCircle className="h-4 w-4 text-indigo-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(stats.avgPrice)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Rata-rata Waktu Tunggu</CardTitle>
                        <Clock className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.avgLeadTime.toFixed(1)} Jam</div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Daftar Produk</CardTitle>
                    <CardDescription>Produk yang disuplai oleh pemasok ini</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-4 mb-6">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cari nama atau SKU produk..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Produk</TableHead>
                                <TableHead>Kategori</TableHead>
                                <TableHead>Harga Satuan</TableHead>
                                <TableHead>Min. Order</TableHead>
                                <TableHead>Kaps. Harian</TableHead>
                                <TableHead>Waktu Tunggu</TableHead>
                                <TableHead>Status</TableHead>
                                {(userRole === "admin" || userRole === "supplier") && (
                                    <TableHead>Aksi</TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {supplierProducts && supplierProducts.length > 0 ? (
                                supplierProducts
                                    .filter(sp => sp.product?.name.toLowerCase().includes(search.toLowerCase()) || sp.product?.sku.toLowerCase().includes(search.toLowerCase()))
                                    .map((sp) => (
                                        <TableRow key={sp.id}>
                                            <TableCell>
                                                <div>
                                                    <p className="font-medium">{sp.product?.name}</p>
                                                    <p className="text-xs text-muted-foreground">{sp.product?.sku}</p>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary">{sp.product?.category || "N/A"}</Badge>
                                            </TableCell>
                                            <TableCell>{formatCurrency(sp.price)}</TableCell>
                                            <TableCell>{sp.min_order_qty} {sp.product?.unit}</TableCell>
                                            <TableCell>
                                                {sp.max_daily_capacity
                                                    ? `${sp.max_daily_capacity} ${sp.product?.unit}`
                                                    : "∞"}
                                            </TableCell>
                                            <TableCell>{sp.lead_time_hours} Jam</TableCell>
                                            <TableCell>
                                                <Badge variant={sp.available ? "default" : "secondary"}>
                                                    {sp.available ? "Tersedia" : "Tidak Tersedia"}
                                                </Badge>
                                            </TableCell>
                                            {(userRole === "admin" || userRole === "supplier") && (
                                                <TableCell className="flex gap-1">
                                                    <Button variant="ghost" size="sm" title="Ubah" asChild>
                                                        <Link href={`/suppliers/${id}/products/${sp.id}/edit`}>
                                                            <Edit className="h-4 w-4" />
                                                        </Link>
                                                    </Button>
                                                    <DeleteProductDialog id={sp.id} supplierId={id} />
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={8} className="h-24 text-center">
                                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                                            <Package className="h-8 w-8 mb-2" />
                                            <p>Belum ada produk yang ditambahkan</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    {totalPages > 1 && (
                        <div className="mt-4">
                            <Pagination currentPage={page} totalPages={totalPages} baseUrl={`/suppliers/${id}/products`} />
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
