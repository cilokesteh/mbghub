"use client"

import { Bell, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import type { Profile, Notification } from "@/lib/types/database"

interface HeaderProps {
  user: Profile | null
  notifications?: Notification[]
  trialDaysLeft?: number | null
  plan?: string | null
}

export function Header({ user, notifications = [], trialDaysLeft = null, plan = null }: HeaderProps) {
  const unreadCount = notifications.filter((n) => !n.is_read).length
  const showTrial = plan === "trial" && trialDaysLeft !== null

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background px-6">
      {showTrial && (
        <div className="hidden md:flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          <span>Uji coba gratis</span>
          <span className="font-bold">
            {trialDaysLeft! > 0 ? `${trialDaysLeft} hari tersisa` : "berakhir hari ini"}
          </span>
        </div>
      )}
      {/* Left Panel */}
      <div className="flex-1 max-w-md">
        <div className="relative">
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center"
                >
                  {unreadCount}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>Notifikasi</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">Tidak ada notifikasi</div>
            ) : (
              notifications.slice(0, 5).map((notification) => (
                <DropdownMenuItem key={notification.id} className="flex flex-col items-start gap-1 p-3">
                  <span className="font-medium">{notification.title}</span>
                  <span className="text-xs text-muted-foreground">{notification.message}</span>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User info for desktop */}
        <div className="hidden md:flex items-center gap-3 ml-2">
          <div className="text-right">
            <p className="text-sm font-medium">{user?.full_name || user?.email || "User"}</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role?.replace("_", " ") || "Staff"}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
            {user?.full_name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || "U"}
          </div>
        </div>
      </div>
    </header>
  )
}
