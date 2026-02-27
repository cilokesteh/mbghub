"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { AttendanceStatus } from "@/lib/types/database"

export async function clockIn(
    photoBase64: string,
    latitude: number,
    longitude: number
) {
    const supabase = await createClient()

    try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return { error: "Non autorisé", success: false }
        }

        // Determine branch ID based on user setup
        const { data: branchUser, error: branchUserError } = await supabase
            .from("branch_users")
            .select("branch_id")
            .eq("user_id", user.id)
            .single()

        const branchId = branchUser?.branch_id || null;

        // Use PostGIS geometry ST_GeogFromText
        const point = `POINT(${longitude} ${latitude})`

        const { data, error } = await supabase
            .from("attendances")
            .insert({
                profile_id: user.id,
                branch_id: branchId,
                date: new Date().toISOString().split("T")[0],
                check_in_location: point,
                check_in_photo: photoBase64,
                status: "present" as AttendanceStatus,
            })
            .select()
            .single()

        if (error) throw error

        revalidatePath("/attendances")
        return { success: true, data }

    } catch (error: any) {
        console.error("Error clocking in:", error)
        return { error: error.message || "Failed to clock in", success: false }
    }
}

export async function clockOut(
    attendanceId: string,
    photoBase64: string,
    latitude: number,
    longitude: number
) {
    const supabase = await createClient()

    try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return { error: "Non autorisé", success: false }
        }

        // Get current attendance to calculate time delta server-side
        const { data: currentAttendance, error: currentError } = await supabase
            .from("attendances")
            .select("check_in_time")
            .eq("id", attendanceId)
            .eq("profile_id", user.id)
            .single()

        if (currentError || !currentAttendance) {
            return { error: "Attendance record not found", success: false }
        }

        // PostGIS format
        const point = `POINT(${longitude} ${latitude})`

        // We calculate work_hours server-side based on timezone differences
        const checkInTime = new Date(currentAttendance.check_in_time).getTime()
        const checkOutTime = new Date().getTime()
        // Difference in hours
        const workHours = (checkOutTime - checkInTime) / (1000 * 60 * 60)

        const { data, error } = await supabase
            .from("attendances")
            .update({
                check_out_time: new Date().toISOString(),
                check_out_location: point,
                check_out_photo: photoBase64,
                work_hours: workHours.toFixed(2)
            })
            .eq("id", attendanceId)
            .eq("profile_id", user.id)
            .select()
            .single()

        if (error) throw error

        revalidatePath("/attendances")
        return { success: true, data }

    } catch (error: any) {
        console.error("Error clocking out:", error)
        return { error: error.message || "Failed to clock out", success: false }
    }
}

export async function getTodayAttendance() {
    const supabase = await createClient()

    try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return { error: "Non autorisé", success: false }
        }

        const today = new Date().toISOString().split("T")[0];

        const { data, error } = await supabase
            .from("attendances")
            .select("*")
            .eq("profile_id", user.id)
            .eq("date", today)
            .maybeSingle()

        if (error && error.code !== "PGRST116") throw error // Ignore single row not found

        return { success: true, data: data || null }
    } catch (error: any) {
        console.error("Error getting today's attendance:", error)
        return { error: error.message || "Failed to fetch attendance", success: false }
    }
}
