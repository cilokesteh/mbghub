"use server"

import { createClient } from "@/lib/supabase/server"
import { BranchDelivery, BranchDeliveryStatus } from "@/lib/types/database"
import { revalidatePath } from "next/cache"

export async function getDeliveries(branchId: string) {
    const supabase = await createClient()

    // Simplified: getting all today's and active deliveries (not completed)
    // Usually we filter by menu_date = today, etc.
    const { data: deliveries, error } = await supabase
        .from("branch_deliveries")
        .select(`
      *,
      menu:menus(menu_date),
      school:schools(name, address),
      driver:profiles!branch_deliveries_driver_id_fkey1(full_name),
      vehicle:vehicles(plate_number)
    `)
        .eq("menu.branch_id", branchId)
        .order("created_at", { ascending: false })

    if (error) {
        console.error("Error fetching deliveries:", error)
        throw new Error("Failed to fetch deliveries")
    }

    return deliveries as unknown as any[]
}

export type UpdateDeliveryInput = {
    id: string
    driverId?: string
    vehicleId?: string
    status?: BranchDeliveryStatus
}

export async function assignDelivery(input: UpdateDeliveryInput) {
    const supabase = await createClient()

    const updates: any = { updated_at: new Date().toISOString() }
    if (input.driverId !== undefined) updates.driver_id = input.driverId
    if (input.vehicleId !== undefined) updates.vehicle_id = input.vehicleId
    if (input.status !== undefined) updates.status = input.status

    const { error } = await supabase
        .from("branch_deliveries")
        .update(updates)
        .eq("id", input.id)

    if (error) {
        console.error("Error updating delivery:", error)
        throw new Error("Failed to assign delivery")
    }

    revalidatePath("/deliveries")
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export type LocationInput = {
    deliveryId: string
    lat: number
    lng: number
}

// Ensure the structure of geojson is correct for parsing
interface PointGeoJSON {
    type: "Point"
    coordinates: [number, number] // [lon, lat]
}

export async function updateDriverLocation(input: LocationInput) {
    const supabase = await createClient()

    // 1. Get current delivery info including the last known coordinates and vehicle
    const { data: delivery, error: deliveryError } = await supabase
        .from("branch_deliveries")
        .select("coords, vehicle_id")
        .eq("id", input.deliveryId)
        .single()

    if (deliveryError || !delivery) {
        throw new Error("Delivery not found")
    }

    let coveredKm = 0

    if (delivery.coords) {
        try {
            // coords might be returned as a GeoJSON Point object in Supabase JS SDK
            // Coordinates array is [longitude, latitude]
            const geo = delivery.coords as unknown as PointGeoJSON
            if (geo && geo.type === "Point" && Array.isArray(geo.coordinates)) {
                const prevLon = geo.coordinates[0]
                const prevLat = geo.coordinates[1]

                coveredKm = haversineDistance(prevLat, prevLon, input.lat, input.lng)
            }
        } catch (e) {
            console.warn("Could not parse previous coords to calculate covered_km", e)
        }
    }

    // Define new point as WKT (Well-Known Text) for PostGIS geography
    const pointWkt = `POINT(${input.lng} ${input.lat})`

    // 2. Insert into delivery_location_logs
    await supabase.from("delivery_location_logs").insert({
        branch_delivery_id: input.deliveryId,
        coords: pointWkt,
        covered_km: coveredKm,
    })

    // 3. Update branch_deliveries current coords
    await supabase
        .from("branch_deliveries")
        .update({ coords: pointWkt })
        .eq("id", input.deliveryId)

    // 4. Update vehicle km and check warnings
    if (delivery.vehicle_id && coveredKm > 0) {
        const { data: vehicle } = await supabase
            .from("vehicles")
            .select("id, last_km, service_km, plate_number, tax_payed_at")
            .eq("id", delivery.vehicle_id)
            .single()

        if (vehicle) {
            const newLastKm = Number(vehicle.last_km || 0) + coveredKm

            await supabase
                .from("vehicles")
                .update({ last_km: newLastKm })
                .eq("id", vehicle.id)

            // Service Warning Logic: e.g. warn if less than 500 km remaining until target service km
            if (vehicle.service_km && newLastKm > 0) {
                const remainingKm = Number(vehicle.service_km) - newLastKm
                if (remainingKm <= 500 && remainingKm > 0) {
                    await createSystemWarning(
                        `Vehicle ${vehicle.plate_number} approaches service limit (in ${remainingKm.toFixed(1)} km) by delivery ID: ${input.deliveryId}`
                    )
                } else if (remainingKm <= 0) {
                    await createSystemWarning(
                        `URGENT: Vehicle ${vehicle.plate_number} exceeded service limit by ${Math.abs(remainingKm).toFixed(1)} km.`
                    )
                }
            }

            // Tax Warning Logic: warn if next tax date is within 30 days
            if (vehicle.tax_payed_at) {
                const lastTaxDate = new Date(vehicle.tax_payed_at)
                const nextTaxDate = new Date(lastTaxDate)
                nextTaxDate.setFullYear(nextTaxDate.getFullYear() + 1) // Assumes yearly tax

                const daysToTax = Math.ceil((nextTaxDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))

                // Reminder within 30 days, or overdue
                if (daysToTax <= 30 && daysToTax > 0) {
                    await createSystemWarning(
                        `REMINDER: Vehicle ${vehicle.plate_number} tax is due in ${daysToTax} days (${nextTaxDate.toDateString()}).`
                    )
                } else if (daysToTax <= 0) {
                    await createSystemWarning(
                        `URGENT: Vehicle ${vehicle.plate_number} tax is OVERDUE by ${Math.abs(daysToTax)} days.`
                    )
                }
            }
        }
    }

    revalidatePath("/deliveries")
}

// Dummy helper to simulate saving to a notifications table
async function createSystemWarning(message: string) {
    const supabase = await createClient()
    // Assuming a notification or alerts table exists, otherwise just console.log for now
    console.log("SYSTEM WARNING:", message)

    try {
        await supabase.from("notifications").insert({
            title: "Vehicle Warning",
            message,
            type: "alert",
            // Note: typically requires a user_id, we just log it or attach to the branch admins
        })
    } catch (e) { /* ignore if notifications logic is complex */ }
}
