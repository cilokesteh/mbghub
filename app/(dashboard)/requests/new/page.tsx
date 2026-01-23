"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ArrowLeft, Plus, Trash2, Check, ChevronsUpDown } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

type Branch = { id: string; name: string }
type Product = { id: string; name: string; sku: string; unit: string }
type RequestItem = {
  product_id: string
  product_name: string
  qty: number
  unit: string
}

export default function NewRequestPage() {
  const router = useRouter()
  const supabase = createBrowserClient()
  const [branches, setBranches] = useState<Branch[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)

  const [branchId, setBranchId] = useState("")
  const [neededBy, setNeededBy] = useState("")
  const [notes, setNotes] = useState("")
  const [items, setItems] = useState<RequestItem[]>([])

  const [selectedProduct, setSelectedProduct] = useState("")
  const [qty, setQty] = useState("")
  const [openCombobox, setOpenCombobox] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    async function fetchData() {
      const [branchRes, productRes] = await Promise.all([
        supabase.from("branches").select("id, name").order("name"),
        supabase.from("products").select("id, name, sku, unit").order("name"),
      ])
      setBranches(branchRes.data || [])
      setProducts(productRes.data || [])
    }
    fetchData()
  }, [supabase])

  const filteredProducts = products
    .filter((product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.sku && product.sku.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .slice(0, 10)

  function addItem() {
    if (!selectedProduct || !qty) return
    const product = products.find((p) => p.id === selectedProduct)
    if (!product) return

    if (items.some((i) => i.product_id === selectedProduct)) {
      setItems(items.map((i) => (i.product_id === selectedProduct ? { ...i, qty: i.qty + Number(qty) } : i)))
    } else {
      setItems([
        ...items,
        {
          product_id: selectedProduct,
          product_name: product.name,
          qty: Number(qty),
          unit: product.unit,
        },
      ])
    }
    setSelectedProduct("")
    setQty("")
    setSearchQuery("")
  }

  function removeItem(productId: string) {
    setItems(items.filter((i) => i.product_id !== productId))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!branchId || items.length === 0) return

    setLoading(true)

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    // Create purchase request
    const { data: request, error: requestError } = await supabase
      .from("purchase_requests")
      .insert({
        branch_id: branchId,
        created_by: user.id,
        status: "open",
        needed_by: neededBy || null,
        notes: notes || null,
      })
      .select("id")
      .single()

    if (requestError || !request) {
      console.error("Error creating request:", requestError)
      setLoading(false)
      return
    }

    // Add items
    const itemsToInsert = items.map((item) => ({
      purchase_request_id: request.id,
      product_id: item.product_id,
      qty: item.qty,
      unit: item.unit,
    }))

    const { error: itemsError } = await supabase.from("purchase_items").insert(itemsToInsert)

    if (itemsError) {
      console.error("Error adding items:", itemsError)
    }

    setLoading(false)
    router.push(`/requests/${request.id}`)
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
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Permintaan Pembelian Baru</h1>
          <p className="text-muted-foreground">Buat permintaan pasokan baru untuk cabang Anda</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Detail Permintaan</CardTitle>
            <CardDescription>Informasi dasar tentang permintaan Anda</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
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
            <CardTitle>Tambah Item</CardTitle>
            <CardDescription>Pilih produk dan jumlah</CardDescription>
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
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                          >
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                          </svg>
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
                              setSelectedProduct(product.id === selectedProduct ? "" : product.id)
                              setOpenCombobox(false)
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedProduct === product.id ? "opacity-100" : "opacity-0"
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
          <Button type="submit" disabled={loading || !branchId || items.length === 0}>
            {loading ? "Membuat..." : "Buat Permintaan"}
          </Button>
        </div>
      </form>
    </div>
  )
}
