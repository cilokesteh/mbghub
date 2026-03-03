"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export type CreateRecipeInput = {
    branchId: string
    name: string
    description?: string
    items: { productId: string; grossQty: number; netQty: number }[]
}

export async function createRecipe(input: CreateRecipeInput) {
    const supabase = await createClient()

    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id

    // 1. Create recipe
    const { data: recipe, error: recipeError } = await supabase
        .from("recipes")
        .insert({
            branch_id: input.branchId,
            name: input.name,
            description: input.description,
            created_by: userId,
        })
        .select()
        .single()

    if (recipeError || !recipe) {
        console.error("Error creating recipe:", recipeError)
        throw new Error("Failed to create recipe")
    }

    // 2. Create recipe items
    if (input.items.length > 0) {
        const itemsToInsert = input.items.map((item) => ({
            recipe_id: recipe.id,
            product_id: item.productId,
            gross_qty: item.grossQty,
            net_qty: item.netQty,
        }))

        const { error: itemsError } = await supabase
            .from("recipe_items")
            .insert(itemsToInsert)

        if (itemsError) {
            console.error("Error inserting recipe items:", itemsError)
            // Rollback not strictly possible without RPC, but we can delete the recipe as fallback
            await supabase.from("recipes").delete().eq("id", recipe.id)
            throw new Error("Failed to add recipe items")
        }
    }

    revalidatePath("/recipes")
    return recipe
}
