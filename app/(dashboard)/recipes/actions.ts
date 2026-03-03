"use server"

import { createClient } from "@/lib/supabase/server"
import { Recipe, RecipeItem } from "@/lib/types/database"

export type RecipeWithItems = Recipe & {
    items: (RecipeItem & {
        product: { name: string; unit: string; id: string }
    })[]
}

export async function getRecipes(branchId: string, page: number = 1, pageSize: number = 10) {
    const supabase = await createClient()

    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    const { data: recipes, count, error } = await supabase
        .from("recipes")
        .select("*, items:recipe_items(*, product:products(id, name, unit))", { count: "exact" })
        .eq("branch_id", branchId)
        .order("name")
        .range(start, end)

    if (error) {
        console.error("Error fetching recipes:", error)
        throw new Error("Failed to fetch recipes")
    }

    return {
        recipes: (recipes as unknown as RecipeWithItems[]) || [],
        count: count || 0,
    }
}
