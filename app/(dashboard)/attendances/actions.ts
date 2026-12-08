"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { AttendanceStatus } from "@/lib/types/database"

const ATTENDANCE_BUCKET = "attendance"

// Upload a base64 data URL to Supabase Storage and return its object path.
// Returns null (and falls back to inline storage) if the upload fails.
async function uploadAttendancePhoto(
    supabase: Awaited<ReturnType<typeof createClient>>,
    userId: string,
    kind: "in" | "out",
    photoBase64: string
): Promise<string | null> {
    const match = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(photoBase64 || "")
    if (!match) return null

    const [, mime, b64] = match
    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg"
    const bytes = Buffer.from(b64, "base64")
    const path = `${userId}/${new Date().toISOString().slice(0, 10)}-${kind}-${crypto.randomUUID()}.${ext}`

    const { error } = await supabase.storage
        .from(ATTENDANCE_BUCKET)
        .upload(path, bytes, { contentType: mime, upsert: false })

    if (error) {
        console.error("Attendance photo upload failed:", error.message)
        return null
    }
    return `${ATTENDANCE_BUCKET}/${path}`
}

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

        // Store the photo in Storage (DB column holds the object path, not the base64 blob).
        const photoPath = await uploadAttendancePhoto(supabase, user.id, "in", photoBase64)

        const { data, error } = await supabase
            .from("attendances")
            .insert({
                profile_id: user.id,
                branch_id: branchId,
                date: new Date().toISOString().split("T")[0],
                check_in_location: point,
                check_in_photo: photoPath ?? photoBase64,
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

        const photoPath = await uploadAttendancePhoto(supabase, user.id, "out", photoBase64)

        const { data, error } = await supabase
            .from("attendances")
            .update({
                check_out_time: new Date().toISOString(),
                check_out_location: point,
                check_out_photo: photoPath ?? photoBase64,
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
