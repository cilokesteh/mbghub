"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Plus, Search, Loader2, BookOpen, Clock, Users, Flame } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { getRecipes, type RecipeWithItems } from "./actions"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"

export default function RecipesPage() {
    const [recipes, setRecipes] = useState<RecipeWithItems[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")

    useEffect(() => {
        async function fetchRecipes() {
            setLoading(true)
            try {
                const supabase = createClient()
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) return

                const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

                let bId = null;
                if (profile?.role === "branch" || profile?.role === "sppg" || profile?.role === "organization") {
                    const { data: branchUser } = await supabase
                        .from(profile.role === "organization" ? "organization_users" : "branch_users")
                        .select(profile.role === "organization" ? "organization_id" : "branch_id")
                        .eq("user_id", user.id)
                        .single()

                    bId = (branchUser as any)?.branch_id || (branchUser as any)?.organization_id;
                    if (profile.role === "organization") {
                        const { data: b } = await supabase.from('branches').select('id').eq('organization_id', bId).limit(1).single()
                        bId = b?.id
                    }
                }

                if (!bId && profile?.role === 'admin') {
                    const { data: b } = await supabase.from('branches').select('id').limit(1).single()
                    bId = b?.id
                }

                if (bId) {
                    const result = await getRecipes(bId)
                    setRecipes(result.recipes)
                }
            } catch (error) {
                console.error("Error fetching recipes:", error)
                toast.error("Gagal memuat resep")
            } finally {
                setLoading(false)
            }
        }

        fetchRecipes()
    }, [])

    const filteredRecipes = recipes.filter(recipe =>
        recipe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        recipe.description?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight">Katalog Resep</h1>
                    <p className="text-sm text-muted-foreground">Kelola daftar resep SPPG dan atur komposisi bahan (Bill of Materials).</p>
                </div>
                <Link href="/recipes/new">
                    <Button className="w-full sm:w-auto">
                        <Plus className="mr-2 h-4 w-4" /> Tambah Resep
                    </Button>
                </Link>
            </div>

            <div className="flex items-center gap-2 max-w-sm">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Cari nama resep..."
                        className="pl-8"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {filteredRecipes.length === 0 ? (
                <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-24 text-center">
                        <div className="rounded-full bg-primary/10 p-6 mb-4">
                            <BookOpen className="h-12 w-12 text-primary" />
                        </div>
                        <h2 className="text-xl font-semibold mb-2">Belum ada resep</h2>
                        <p className="text-muted-foreground mb-6 max-w-sm">
                            Mulai tambahkan resep masakan beserta komposisi bahan bakunya untuk keperluan SPPG.
                        </p>
                        <Link href="/recipes/new">
                            <Button>
                                <Plus className="mr-2 h-4 w-4" /> Buat Resep Pertama
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredRecipes.map((recipe) => (
                        <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
                            <Card className="h-full hover:shadow-md transition-shadow cursor-pointer overflow-hidden border-border group">
                                <CardHeader className="pb-3 border-b bg-muted/30">
                                    <div className="flex justify-between items-start">
                                        <CardTitle className="text-lg line-clamp-1 group-hover:text-primary transition-colors">{recipe.name}</CardTitle>
                                    </div>
                                    <CardDescription className="line-clamp-2 mt-2 min-h-[40px]">
                                        {recipe.description || "Tidak ada deskripsi resep."}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="pt-4 pb-2">
                                    <div className="flex flex-col gap-3">
                                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                                            <span className="flex items-center"><Flame className="mr-1 h-3.5 w-3.5" /> Bahan Baku</span>
                                            <span className="font-medium text-foreground">{recipe.items?.length || 0} Item</span>
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="pt-2 bg-muted/10">
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {recipe.items?.slice(0, 3).map((item) => (
                                            <Badge key={item.id} variant="secondary" className="font-normal text-xs bg-background border">
                                                {item.product?.name}
                                            </Badge>
                                        ))}
                                        {(recipe.items?.length || 0) > 3 && (
                                            <Badge variant="outline" className="text-xs text-muted-foreground border-dashed">
                                                +{(recipe.items?.length || 0) - 3} lagi
                                            </Badge>
                                        )}
                                    </div>
                                </CardFooter>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}
