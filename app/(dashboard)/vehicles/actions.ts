"use server"

import { createClient } from "@/lib/supabase/server"
import { Vehicle } from "@/lib/types/database"
import { revalidatePath } from "next/cache"

export async function getVehicles(branchId: string): Promise<Vehicle[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .eq("branch_id", branchId)
        .order("plate_number")

    if (error) {
        console.error("Error fetching vehicles:", error)
        throw new Error("Failed to fetch vehicles")
    }

    return data as Vehicle[]
}

export type CreateVehicleInput = {
    branch_id: string
    plate_number: string
    last_km?: number
    service_km?: number
    last_service_km?: number
    tax_price?: number
    tax_payed_at?: string
    last_tax_payed_at?: string
}

export async function createVehicle(input: CreateVehicleInput) {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("vehicles")
        .insert({
            branch_id: input.branch_id,
            plate_number: input.plate_number,
            last_km: input.last_km || 0,
            service_km: input.service_km || 0,
            last_service_km: input.last_service_km || 0,
            tax_price: input.tax_price || 0,
            tax_payed_at: input.tax_payed_at || null,
            last_tax_payed_at: input.last_tax_payed_at || null,
        })
        .select()
        .single()

    if (error) {
        console.error("Error creating vehicle:", error)
        throw new Error("Failed to create vehicle")
    }

    revalidatePath("/vehicles")
    return data as Vehicle
}

export type UpdateVehicleInput = {
    id: string
    plate_number?: string
    last_km?: number
    service_km?: number
    last_service_km?: number
    tax_price?: number
    tax_payed_at?: string
    last_tax_payed_at?: string
}

export async function updateVehicle(input: UpdateVehicleInput) {
    const supabase = await createClient()

    const updateData: any = {}
    if (input.plate_number !== undefined) updateData.plate_number = input.plate_number
    if (input.last_km !== undefined) updateData.last_km = input.last_km
    if (input.service_km !== undefined) updateData.service_km = input.service_km
    if (input.last_service_km !== undefined) updateData.last_service_km = input.last_service_km
    if (input.tax_price !== undefined) updateData.tax_price = input.tax_price
    if (input.tax_payed_at !== undefined) updateData.tax_payed_at = input.tax_payed_at
    if (input.last_tax_payed_at !== undefined) updateData.last_tax_payed_at = input.last_tax_payed_at

    const { error } = await supabase
        .from("vehicles")
        .update(updateData)
        .eq("id", input.id)

    if (error) {
        console.error("Error updating vehicle:", error)
        throw new Error("Failed to update vehicle")
    }

    revalidatePath("/vehicles")
}

export async function deleteVehicle(id: string) {
    const supabase = await createClient()

    const { error } = await supabase.from("vehicles").delete().eq("id", id)

    if (error) {
        console.error("Error deleting vehicle:", error)
        throw new Error("Failed to delete vehicle")
    }

    revalidatePath("/vehicles")
}
