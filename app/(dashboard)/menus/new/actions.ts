"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { validateMenuDateAhead } from "./../actions"

export type CreateMenuInput = {
    branchId: string
    menuDate: string
    items: { recipeId?: string; productId?: string; plannedQuantity: number }[]
}

async function calculateTotalPax(branchId: string): Promise<number> {
    const supabase = await createClient()
    const { data: schools, error } = await supabase
        .from("schools")
        .select("total_students")
        .eq("branch_id", branchId)
        .eq("is_active", true)

    if (error) {
        console.error("Error calculating total pax:", error)
        return 0
    }

    return schools.reduce((sum, school) => sum + (school.total_students || 0), 0)
}

export async function createMenu(input: CreateMenuInput) {
    await validateMenuDateAhead(input.menuDate)

    const supabase = await createClient()
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id

    const totalPax = await calculateTotalPax(input.branchId)

    const { data: menu, error: menuError } = await supabase
        .from("menus")
        .insert({
            branch_id: input.branchId,
            menu_date: input.menuDate,
            total_pax: totalPax,
            status: "draft",
            created_by: userId,
        })
        .select()
        .single()

    if (menuError || !menu) {
        console.error("Error creating menu:", menuError)
        throw new Error("Failed to create menu")
    }

    if (input.items.length > 0) {
        const itemsToInsert = input.items.map((item) => ({
            menu_id: menu.id,
            recipe_id: item.recipeId || null,
            product_id: item.productId || null,
            planned_quantity: item.plannedQuantity,
        }))

        const { error: itemsError } = await supabase.from("menu_items").insert(itemsToInsert)
        if (itemsError) {
            await supabase.from("menus").delete().eq("id", menu.id)
            console.error("Error inserting menu items:", itemsError)
            throw new Error("Failed to add menu items")
        }
    }

    revalidatePath("/menus")
    return menu
}
