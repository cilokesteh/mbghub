import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Edit, Package, Trash2 } from "lucide-react"
import Link from "next/link"
import { AddProductDialog } from "./add-product-dialog"
import { DeleteProductButton } from "./delete-product-button"

export default async function SupplierProductsPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const supabase = await createClient()

    const { data: supplier } = await supabase.from("suppliers").select("*").eq("id", id).single()

    if (!supplier) {
        notFound()
    }

    // Fetch supplier products
    const { data: supplierProducts } = await supabase
        .from("supplier_products")
        .select(`
      *,
      product:products(*)
    `)
        .eq("supplier_id", id)
        .order("created_at", { ascending: false })

    // Fetch all active products to check which ones can be added
    const { data: allProducts } = await supabase
        .from("products")
        .select("id, name, sku, unit")
        .eq("is_active", true)
        .order("name")

    // Filter available products (those not yet linked to this supplier)
    const existingProductIds = new Set(supplierProducts?.map((sp) => sp.product_id))
    const availableProducts = allProducts?.filter((p) => !existingProductIds.has(p.id)) || []

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            minimumFractionDigits: 0,
        }).format(amount)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href={`/suppliers/${id}`}>
                        <Button variant="ghost" size="icon">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Kelola Produk Pemasok</h1>
                        <p className="text-muted-foreground">
                            {supplier.name} - {supplier.city}
                        </p>
                    </div>
                </div>
                <AddProductDialog supplierId={id} availableProducts={availableProducts} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Daftar Produk</CardTitle>
                    <CardDescription>Produk yang disuplai oleh pemasok ini</CardDescription>
                </CardHeader>
                <CardContent>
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
                                <TableHead className="w-[100px]">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {supplierProducts && supplierProducts.length > 0 ? (
                                supplierProducts.map((sp) => (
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
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Link href={`/suppliers/${id}/products/${sp.id}/edit`}>
                                                    <Button variant="ghost" size="icon" className="hover:text-primary">
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                </Link>
                                                <DeleteProductButton id={sp.id} supplierId={id} />
                                            </div>
                                        </TableCell>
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
                </CardContent>
            </Card>
        </div>
    )
}
