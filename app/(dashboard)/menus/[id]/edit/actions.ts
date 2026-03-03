"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { validateMenuDateAhead } from "./../../actions"

export type UpdateMenuInput = {
    id: string
    menuDate?: string
    items?: { id?: string; recipeId?: string; productId?: string; plannedQuantity: number }[]
}

export async function updateMenu(input: UpdateMenuInput) {
    const supabase = await createClient()

    // If date changes, validate it
    if (input.menuDate) {
        await validateMenuDateAhead(input.menuDate)
    }

    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id

    // 1. Update basic info
    const updates: any = { updated_at: new Date().toISOString() }
    if (input.menuDate) updates.menu_date = input.menuDate

    const { error: menuError } = await supabase.from("menus").update(updates).eq("id", input.id)

    if (menuError) {
        throw new Error("Failed to update menu")
    }

    // 2. Clear and recreate items if specified
    if (input.items) {
        await supabase.from("menu_items").delete().eq("menu_id", input.id)

        if (input.items.length > 0) {
            const itemsToInsert = input.items.map((item) => ({
                menu_id: input.id,
                recipe_id: item.recipeId || null,
                product_id: item.productId || null,
                planned_quantity: item.plannedQuantity,
            }))

            const { error: itemsError } = await supabase.from("menu_items").insert(itemsToInsert)
            if (itemsError) throw new Error("Failed to update menu items")
        }
    }

    revalidatePath("/menus")
    revalidatePath(`/menus/${input.id}`)
}
