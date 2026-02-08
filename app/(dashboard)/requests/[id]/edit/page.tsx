"use strict";
"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Plus, Trash2, Check, ChevronsUpDown, Loader2, Save } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getRequest, updateRequest, type RequestItem } from "./actions";

type Branch = { id: string; name: string };
type Product = { id: string; name: string; sku: string; unit: string };
type RequestItemUI = RequestItem & {
    product_name: string;
};

export default function EditRequestPage() {
    const router = useRouter();
    const params = useParams();
    const requestId = typeof params.id === "string" ? params.id : "";

    const [branches, setBranches] = useState<Branch[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [errorHeader, setErrorHeader] = useState<string | null>(null);

    const [branchId, setBranchId] = useState("");
    const [neededBy, setNeededBy] = useState("");
    const [notes, setNotes] = useState("");
    const [items, setItems] = useState<RequestItemUI[]>([]);

    const [userRole, setUserRole] = useState<string | null>(null);

    const [selectedProduct, setSelectedProduct] = useState("");
    const [qty, setQty] = useState("");
    const [openCombobox, setOpenCombobox] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const [isSavingDraft, setIsSavingDraft] = useState(false);

    useEffect(() => {
        async function fetchData() {
            if (!requestId) return;
            try {
                const result = await getRequest(requestId);

                if (result.error) {
                    setErrorHeader(result.error);
                    setLoadingInitial(false);
                    return;
                }

                const req = result.request;
                setBranches(result.branches || []);
                setProducts(result.products || []);
                setUserRole(result.userRole || "");

                // Pre-fill form
                setBranchId(req.branch_id);
                setNeededBy(req.needed_by ? req.needed_by.slice(0, 16) : ""); // Format for datetime-local
                setNotes(req.notes || "");

                // Map items
                if (req.purchase_items) {
                    const mappedItems = req.purchase_items.map((pi: any) => ({
                        product_id: pi.product_id,
                        qty: pi.qty,
                        unit: pi.unit,
                        product_name: pi.products?.name || "Unknown Product"
                    }));
                    setItems(mappedItems);
                }

            } catch (err) {
                console.error("Failed to fetch request data", err);
                setErrorHeader("Terjadi kesalahan saat memuat data.");
            } finally {
                setLoadingInitial(false);
            }
        }
        fetchData();
    }, [requestId]);

    const filteredProducts = products
        .filter((product) =>
            product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (product.sku && product.sku.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        .slice(0, 10);

    function addItem() {
        if (!selectedProduct || !qty) return;
        const product = products.find((p) => p.id === selectedProduct);
        if (!product) return;

        if (items.some((i) => i.product_id === selectedProduct)) {
            setItems(items.map((i) => (i.product_id === selectedProduct ? { ...i, qty: i.qty + Number(qty) } : i)));
        } else {
            setItems([
                ...items,
                {
                    product_id: selectedProduct,
                    product_name: product.name,
                    qty: Number(qty),
                    unit: product.unit,
                },
            ]);
        }
        setSelectedProduct("");
        setQty("");
        setSearchQuery("");
    }

    function removeItem(productId: string) {
        setItems(items.filter((i) => i.product_id !== productId));
    }

    async function handleUpdate(status: "open" | "draft") {
        if (!branchId || items.length === 0) return;

        if (status === "open") setLoading(true);
        else setIsSavingDraft(true);

        const minimalItems = items.map(item => ({
            product_id: item.product_id,
            qty: item.qty,
            unit: item.unit
        }));

        const result = await updateRequest(requestId, branchId, neededBy, notes, minimalItems, status);

        if (result.success) {
            router.push(`/requests/${requestId}`);
        } else {
            alert(result.error || "Gagal memperbarui permintaan");
        }

        setLoading(false);
        setIsSavingDraft(false);
    }

    if (loadingInitial) {
        return (
            <div className="flex items-center justify-center h-[50vh]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (errorHeader) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <p className="text-destructive mb-4 text-lg font-medium">{errorHeader}</p>
                <Button asChild>
                    <Link href="/requests">Kembali ke Daftar</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/requests">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Edit Permintaan</h1>
                    <p className="text-muted-foreground">Perbarui detail permintaan draf ini</p>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Detail Permintaan</CardTitle>
                        <CardDescription>Informasi dasar tentang permintaan Anda</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        {userRole !== "branch" && (
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="branch">Cabang *</Label>
                                <Select value={branchId} onValueChange={setBranchId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih cabang" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {branches.map((branch) => (
                                            <SelectItem key={branch.id} value={branch.id}>
                                                {branch.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="neededBy">Dibutuhkan Pada</Label>
                            <Input
                                id="neededBy"
                                type="datetime-local"
                                value={neededBy}
                                onChange={(e) => setNeededBy(e.target.value)}
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="notes">Catatan</Label>
                            <Textarea
                                id="notes"
                                placeholder="Instruksi atau persyaratan khusus..."
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={3}
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Edit Item</CardTitle>
                        <CardDescription>Tambah atau hapus produk</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex gap-2">
                            <div className="flex-1">
                                <Popover open={openCombobox} onOpenChange={setOpenCombobox} modal={true}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            aria-expanded={openCombobox}
                                            className="w-full justify-between"
                                        >
                                            {selectedProduct
                                                ? products.find((product) => product.id === selectedProduct)?.name
                                                : "Pilih produk..."}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[300px] p-0" align="start" disablePortal={true}>
                                        <div className="flex flex-col">
                                            <div className="flex items-center border-b px-3">
                                                <div className="mr-2 h-4 w-4 shrink-0 opacity-50">
                                                    <Check className="h-4 w-4 opacity-0" /> {/* Reuse component just for spacing if needed or direct SVG */}
                                                    {/* Using the same SVG as new page for consistency if possible, or Lucide's Search */}
                                                </div>
                                                <input
                                                    className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                                    placeholder="Cari produk..."
                                                    value={searchQuery}
                                                    onChange={(e) => setSearchQuery(e.target.value)}
                                                    autoFocus
                                                />
                                            </div>
                                            <div className="max-h-[300px] overflow-y-auto p-1">
                                                {filteredProducts.length === 0 && (
                                                    <div className="py-6 text-center text-sm text-muted-foreground">
                                                        Produk tidak ditemukan.
                                                    </div>
                                                )}
                                                {filteredProducts.map((product) => (
                                                    <div
                                                        key={product.id}
                                                        className={cn(
                                                            "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
                                                            selectedProduct === product.id ? "bg-accent text-accent-foreground" : ""
                                                        )}
                                                        onClick={() => {
                                                            setSelectedProduct(product.id === selectedProduct ? "" : product.id);
                                                            setOpenCombobox(false);
                                                        }}
                                                    >
                                                        <Check
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                "opacity-0",
                                                                selectedProduct === product.id && "opacity-100"
                                                            )}
                                                        />
                                                        {product.name} ({product.unit})
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <Input
                                type="number"
                                placeholder="Jml"
                                className="w-24"
                                value={qty}
                                onChange={(e) => setQty(e.target.value)}
                                min={1}
                            />
                            <Button type="button" variant="outline" onClick={addItem}>
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>

                        {items.length > 0 && (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Produk</TableHead>
                                        <TableHead>Jumlah</TableHead>
                                        <TableHead></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map((item) => (
                                        <TableRow key={item.product_id}>
                                            <TableCell>{item.product_name}</TableCell>
                                            <TableCell>
                                                {item.qty} {item.unit}
                                            </TableCell>
                                            <TableCell>
                                                <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(item.product_id)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>

                <div className="lg:col-span-2 flex justify-end gap-2">
                    <Button variant="outline" type="button" asChild>
                        <Link href="/requests">Batal</Link>
                    </Button>
                    <Button
                        variant="secondary"
                        type="button"
                        onClick={() => handleUpdate("draft")}
                        disabled={loading || isSavingDraft || !branchId || items.length === 0}
                    >
                        {isSavingDraft ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Menyimpan...
                            </>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Simpan Draf
                            </>
                        )}
                    </Button>
                    <Button
                        type="button"
                        onClick={() => handleUpdate("open")}
                        disabled={loading || isSavingDraft || !branchId || items.length === 0}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Memproses...
                            </>
                        ) : "Simpan & Buka Permintaan"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
