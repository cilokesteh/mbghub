"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, ShoppingCart, Loader2 } from "lucide-react"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { assignSupplier } from "./actions"

interface SupplierTableProps {
    supplierProducts: any[]
    purchaseItemId?: string
}

export function SupplierTable({ supplierProducts, purchaseItemId }: SupplierTableProps) {
    const router = useRouter()
    const [loadingId, setLoadingId] = useState<string | null>(null)

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            minimumFractionDigits: 0,
        }).format(amount)
    }

    const handleSelect = async (supplierId: string) => {
        if (!purchaseItemId) return

        setLoadingId(supplierId)
        try {
            const result = await assignSupplier(purchaseItemId, supplierId)

            if (result.error) {
                toast.error("Gagal memilih pemasok", {
                    description: result.error,
                })
            } else {
                toast.success("Berhasil", {
                    description: "Pemasok berhasil dipilih untuk permintaan ini.",
                })
                // Optionally redirect back to the request details?
                // Or just show success. Let's just create success for now.
                // User might want to browse more? Or maybe go back.
                // Let's assume user wants to go back to request details to verify?
                // But we don't know the request ID here easily without fetching it again or passing it.
                // So just show success toast.
            }
        } catch (error) {
            toast.error("Error", {
                description: "Terjadi kesalahan saat memilih pemasok.",
            })
        } finally {
            setLoadingId(null)
        }
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Pemasok</TableHead>
                    <TableHead>Harga</TableHead>
                    <TableHead>Lead Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px] text-right">Aksi</TableHead>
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
                        <TableCell>{formatCurrency(sp.price)}</TableCell>
                        <TableCell>{sp.lead_time_hours}h</TableCell>
                        <TableCell>
                            <Badge variant={sp.available ? "default" : "secondary"}>
                                {sp.available ? "Tersedia" : "Tidak"}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                                <Button variant="ghost" size="icon" asChild>
                                    <Link href={`/suppliers/${sp.supplier?.id}`}>
                                        <ArrowLeft className="h-4 w-4 rotate-180" />
                                    </Link>
                                </Button>
                                {purchaseItemId && (
                                    <Button
                                        variant="default"
                                        size="icon"
                                        onClick={() => handleSelect(sp.supplier?.id)}
                                        disabled={loadingId === sp.supplier?.id}
                                        title="Pilih Pemasok ini"
                                    >
                                        {loadingId === sp.supplier?.id ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <ShoppingCart className="h-4 w-4" />
                                        )}
                                    </Button>
                                )}
                            </div>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}
