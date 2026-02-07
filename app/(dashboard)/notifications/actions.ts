"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export type Notification = {
    id: string
    type: string
    title: string
    message: string
    is_read: boolean
    created_at: string
    data: Record<string, unknown>
}

export async function getNotifications() {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return []
    }

    const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50)

    return (data as Notification[]) || []
}

export async function markNotificationAsRead(id: string) {
    const supabase = await createClient()

    await supabase.from("notifications").update({ is_read: true }).eq("id", id)

    revalidatePath("/notifications")
}

export async function markAllNotificationsAsRead() {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return
    }

    await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", user.id)
        .eq("is_read", false)

    revalidatePath("/notifications")
}

export async function deleteNotification(id: string) {
    const supabase = await createClient()

    await supabase.from("notifications").delete().eq("id", id)

    revalidatePath("/notifications")
}
