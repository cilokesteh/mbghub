"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export type CreateConfirmationInput = {
    deliveryId: string
    receivedPax: number
    foodConditionRating: number
    foodVarietyRating: number
    tasteRating: number
    notes?: string
    spoiledItems?: { menuItemId: string; note: string }[]
}

export async function createDeliveryConfirmation(input: CreateConfirmationInput) {
    const supabase = await createClient()

    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) {
        throw new Error("Not authenticated")
    }
    const userId = userData.user.id

    // 1. Verify delivery exists and check school authorization
    const { data: delivery, error: deliveryError } = await supabase
        .from("branch_deliveries")
        .select("id, school_id, status")
        .eq("id", input.deliveryId)
        .single()

    if (deliveryError || !delivery) {
        throw new Error("Delivery not found")
    }

    if (delivery.status === "confirmed") {
        throw new Error("Delivery is already confirmed")
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single()

    if (profile?.role === "school") {
        // Check if user belongs to this school
        const { data: schoolUser } = await supabase
            .from("school_users")
            .select("id")
            .eq("user_id", userId)
            .eq("school_id", delivery.school_id)
            .single()

        if (!schoolUser) {
            throw new Error("Unauthorized to confirm delivery for this school")
        }
    }

    // 2. Insert Confirmation
    const { data: confirmation, error: confError } = await supabase
        .from("delivery_confirmations")
        .insert({
            branch_delivery_id: input.deliveryId,
            received_pax: input.receivedPax,
            food_condition_rating: input.foodConditionRating,
            food_variety_rating: input.foodVarietyRating,
            taste_rating: input.tasteRating,
            notes: input.notes,
            confirmed_by: userId,
        })
        .select("id")
        .single()

    if (confError || !confirmation) {
        console.error("Error creating confirmation:", confError)
        throw new Error("Failed to create confirmation")
    }

    // 3. Insert Spoiled Items if any
    if (input.spoiledItems && input.spoiledItems.length > 0) {
        const itemsToInsert = input.spoiledItems.map(item => ({
            confirmation_id: confirmation.id,
            menu_item_id: item.menuItemId,
            note: item.note
        }))

        const { error: spoiledError } = await supabase
            .from("spoiled_menu_items")
            .insert(itemsToInsert)

        if (spoiledError) {
            console.error("Error inserting spoiled items:", spoiledError)
            // Rollback logic could be applied here
            throw new Error("Failed to report spoiled items")
        }
    }

    // 4. Update delivery status to confirmed
    const { error: updateError } = await supabase
        .from("branch_deliveries")
        .update({
            status: "confirmed",
            arrival_time: new Date().toISOString()
        })
        .eq("id", input.deliveryId)

    if (updateError) {
        console.error("Error updating delivery status:", updateError)
        throw new Error("Failed to update delivery status")
    }

    revalidatePath("/confirmations")
    revalidatePath("/deliveries")

    return confirmation
}

export async function getSchoolDeliveryHistory(schoolId: string) {
    const supabase = await createClient()

    const { data: deliveries, error } = await supabase
        .from("branch_deliveries")
        .select(`
      id,
      pax,
      status,
      arrival_time,
      menu:menus(menu_date),
      confirmation:delivery_confirmations(
        received_pax, 
        food_condition_rating, 
        food_variety_rating, 
        taste_rating,
        spoiled_items:spoiled_menu_items(note, menu_item:menu_items(recipe:recipes(name), product:products(name)))
      )
    `)
        .eq("school_id", schoolId)
        .order("created_at", { ascending: false })

    if (error) {
        console.error("Error fetching school deliveries:", error)
        throw new Error("Failed to fetch history")
    }

    return deliveries
}
