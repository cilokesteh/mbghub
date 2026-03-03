"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { RecipeWithItems } from "../actions"

export async function getRecipe(id: string): Promise<RecipeWithItems | null> {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("recipes")
        .select("*, items:recipe_items(*, product:products(id, name, unit))")
        .eq("id", id)
        .single()

    if (error) {
        console.error("Error fetching recipe:", error)
        return null
    }

    return data as unknown as RecipeWithItems
}

export type UpdateRecipeInput = {
    id: string
    name: string
    description?: string
    items: { id?: string; productId: string; grossQty: number; netQty: number }[]
}

export async function updateRecipe(input: UpdateRecipeInput) {
    const supabase = await createClient()

    // 1. Update recipe basic info
    const { error: recipeError } = await supabase
        .from("recipes")
        .update({
            name: input.name,
            description: input.description,
            updated_at: new Date().toISOString(),
        })
        .eq("id", input.id)

    if (recipeError) {
        console.error("Error updating recipe:", recipeError)
        throw new Error("Failed to update recipe")
    }

    // 2. Handle items: delete all old items and insert new ones (simpler approach)
    const { error: deleteError } = await supabase
        .from("recipe_items")
        .delete()
        .eq("recipe_id", input.id)

    if (deleteError) {
        console.error("Error clearing old recipe items:", deleteError)
        throw new Error("Failed to update recipe items")
    }

    if (input.items.length > 0) {
        const itemsToInsert = input.items.map((item) => ({
            recipe_id: input.id,
            product_id: item.productId,
            gross_qty: item.grossQty,
            net_qty: item.netQty,
        }))

        const { error: insertError } = await supabase
            .from("recipe_items")
            .insert(itemsToInsert)

        if (insertError) {
            console.error("Error inserting updated recipe items:", insertError)
            throw new Error("Failed to insert updated recipe items")
        }
    }

    revalidatePath("/recipes")
    revalidatePath(`/recipes/${input.id}`)
}

export async function deleteRecipe(id: string) {
    const supabase = await createClient()

    const { error } = await supabase.from("recipes").delete().eq("id", id)

    if (error) {
        console.error("Error deleting recipe:", error)
        throw new Error("Failed to delete recipe")
    }

    revalidatePath("/recipes")
}

// Utility: Calculate total ingredient requirements scaled by Pax
export async function calculateRecipeRequirements(recipeId: string, pax: number) {
    const recipe = await getRecipe(recipeId)
    if (!recipe) throw new Error("Recipe not found")

    // Assuming the base quantities in recipe_items are for 1 Pax.
    // Multiply by pax to scale.
    const scaledItems = recipe.items.map((item) => ({
        productId: item.product_id,
        productName: item?.product?.name,
        unit: item?.product?.unit,
        grossQty: Number(item.gross_qty) * pax,
        netQty: Number(item.net_qty) * pax,
    }))

    return {
        recipeName: recipe.name,
        pax,
        ingredients: scaledItems,
    }
}
