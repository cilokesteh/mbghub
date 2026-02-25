"use server"

import { createClient } from "@/lib/supabase/server"
import { Menu, MenuItem, MenuStatus } from "@/lib/types/database"
import { revalidatePath } from "next/cache"
import { calculateRecipeRequirements } from "../recipes/actions"

export type MenuWithItems = Menu & {
    items: (MenuItem & {
        recipe?: { name: string; id: string }
        product?: { name: string; unit: string; id: string }
    })[]
}

export async function getMenus(branchId: string, page: number = 1, pageSize: number = 10) {
    const supabase = await createClient()

    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    const { data: menus, count, error } = await supabase
        .from("menus")
        .select("*, items:menu_items(*, recipe:recipes(id, name), product:products(id, name, unit))", { count: "exact" })
        .eq("branch_id", branchId)
        .order("menu_date", { ascending: false })
        .range(start, end)

    if (error) {
        console.error("Error fetching menus:", error)
        throw new Error("Failed to fetch menus")
    }

    return {
        menus: (menus as unknown as MenuWithItems[]) || [],
        count: count || 0,
    }
}

export async function getMenu(id: string): Promise<MenuWithItems | null> {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("menus")
        .select("*, items:menu_items(*, recipe:recipes(id, name), product:products(id, name, unit))")
        .eq("id", id)
        .single()

    if (error) {
        console.error("Error fetching menu:", error)
        return null
    }

    return data as unknown as MenuWithItems
}

function validateMenuDateAhead(menuDateStr: string) {
    const menuDate = new Date(menuDateStr)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const diffTime = Math.abs(menuDate.getTime() - today.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 14) {
        throw new Error("Menu must be planned at least 14 days in advance")
    }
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

export type CreateMenuInput = {
    branchId: string
    menuDate: string
    items: { recipeId?: string; productId?: string; plannedQuantity: number }[]
}

export async function createMenu(input: CreateMenuInput) {
    validateMenuDateAhead(input.menuDate)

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
            created_by: userId,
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

export type UpdateMenuInput = {
    id: string
    menuDate?: string
    items?: { id?: string; recipeId?: string; productId?: string; plannedQuantity: number }[]
}

export async function updateMenu(input: UpdateMenuInput) {
    const supabase = await createClient()

    // If date changes, validate it
    if (input.menuDate) {
        validateMenuDateAhead(input.menuDate)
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
                created_by: userId,
            }))

            const { error: itemsError } = await supabase.from("menu_items").insert(itemsToInsert)
            if (itemsError) throw new Error("Failed to update menu items")
        }
    }

    revalidatePath("/menus")
    revalidatePath(`/menus/${input.id}`)
}

export async function deductInventoryForMenu(menuId: string) {
    const supabase = await createClient()
    const menu = await getMenu(menuId)
    if (!menu) throw new Error("Menu not found")

    // For every recipe, calculate ingredients based on planned_quantity
    // For every direct product, just use planned_quantity
    // Then deduct from inventory

    let inventoryDeductions: Record<string, number> = {}

    for (const item of menu.items) {
        if (item.recipe_id) {
            // It's a recipe, scale all ingredients inside it by planned_quantity
            const scaledRecipe = await calculateRecipeRequirements(item.recipe_id, Number(item.planned_quantity))
            for (const ingredient of scaledRecipe.ingredients) {
                inventoryDeductions[ingredient.productId] = (inventoryDeductions[ingredient.productId] || 0) + ingredient.netQty
            }
        } else if (item.product_id) {
            // It's a standalone product
            inventoryDeductions[item.product_id] = (inventoryDeductions[item.product_id] || 0) + Number(item.planned_quantity)
        }
    }

    // Note: this simple deduction logic assumes one central inventory record per product per branch.
    for (const [productId, qtyToDeduct] of Object.entries(inventoryDeductions)) {
        // get current inventory
        const { data: currentInv } = await supabase
            .from("inventory")
            .select("qty, id")
            .eq("branch_id", menu.branch_id)
            .eq("product_id", productId)
            .single()

        if (currentInv) {
            await supabase
                .from("inventory")
                .update({ qty: Number(currentInv.qty) - qtyToDeduct })
                .eq("id", currentInv.id)
        } else {
            console.warn(`Attempted to deduct ${qtyToDeduct} for product ${productId} but no inventory record found.`)
            // Could alternatively create negative inventory row, or throw error depending on strictness
        }
    }
}

export async function generateDeliveriesForMenu(menuId: string) {
    const supabase = await createClient()
    const menu = await getMenu(menuId)
    if (!menu) throw new Error("Menu not found")

    // Find all active schools for this branch
    const { data: schools, error: schoolsError } = await supabase
        .from("schools")
        .select("id, total_students")
        .eq("branch_id", menu.branch_id)
        .eq("is_active", true)

    if (schoolsError || !schools) {
        console.error("Error fetching schools for delivery:", schoolsError)
        throw new Error("Failed to fetch schools for delivery generation")
    }

    // Generate 1 delivery per school
    const deliveriesToInsert = schools.map(school => ({
        menu_id: menu.id,
        school_id: school.id,
        pax: school.total_students || 0,
        status: 'waiting'
    }))

    if (deliveriesToInsert.length > 0) {
        const { error: insertError } = await supabase.from("branch_deliveries").insert(deliveriesToInsert)
        if (insertError) {
            console.error("Error generating deliveries:", insertError)
            throw new Error("Failed to generate deliveries")
        }
    }
}

export async function changeMenuStatus(id: string, currentStatus: MenuStatus, newStatus: MenuStatus) {
    const supabase = await createClient()

    const { error } = await supabase
        .from("menus")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", id)

    if (error) {
        throw new Error("Failed to update status")
    }

    // Trigger side effects
    if (currentStatus === "open" && newStatus === "preparing") {
        // Reduce inventory when moving from open to preparing
        try {
            await deductInventoryForMenu(id)
        } catch (e) {
            console.error("Failed to deduct inventory. Rolling back status.", e)
            await supabase.from("menus").update({ status: currentStatus }).eq("id", id)
            throw new Error("Inventory deduction failed. Status not changed.")
        }
    }

    if (newStatus === "delivering") {
        // Generate delivery records per school when moving to delivering
        try {
            await generateDeliveriesForMenu(id)
        } catch (e) {
            console.error("Failed to generate deliveries.", e)
            // Usually would rollback workflow state to packing, but assuming idempotent or manual intervention
            throw new Error("Failed to generate deliveries.")
        }
    }

    revalidatePath("/menus")
    revalidatePath(`/menus/${id}`)
}
