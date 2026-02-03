"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  Package,
  LayoutDashboard,
  Landmark,
  Building2,
  Truck,
  ShoppingCart,
  ClipboardList,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  Menu,
  Users,
  Box,
  School,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import type { Profile } from "@/lib/types/database"

interface SidebarProps {
  user: Profile | null
  supplierId?: string | null
}

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Yayasan", href: "/organizations", icon: Landmark },
  { name: "SPPG", href: "/branches", icon: Building2 },
  { name: "Pemasok", href: "/suppliers", icon: Truck },
  { name: "Sekolah", href: "/schools", icon: School },
  { name: "Produk", href: "/products", icon: Box },
  { name: "Permintaan", href: "/requests", icon: ClipboardList },
  { name: "Pesanan", href: "/orders", icon: ShoppingCart },
  { name: "Analisis", href: "/analytics", icon: BarChart3 },
]

const adminNavigation = [
  { name: "Pengguna", href: "/users", icon: Users },
]

export function Sidebar({ user, supplierId }: SidebarProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const router = useRouter()

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/auth/login")
  }

  const isAdmin = user?.role === "admin"
  const isOrganization = user?.role === "organization"
  const isSupplier = user?.role === "supplier"
  const isSchool = user?.role === "school"
  const isCentralSupervisor = user?.role === "central_supervisor"
  const isRegionalSupervisor = user?.role === "regional_supervisor"
  const isBranch = user?.role === "branch"

  let filteredNavigation = navigation

  if (isOrganization) {
    filteredNavigation = navigation.filter((item) =>
      ["/dashboard", "/branches", "/suppliers", "/products", "/requests", "/orders"].includes(item.href),
    )
  } else if (isSupplier) {
    filteredNavigation = navigation.filter((item) => ["/dashboard"].includes(item.href))
    if (supplierId) {
      filteredNavigation.push({ name: "Kelola Produk", href: `/suppliers/${supplierId}/products`, icon: Package })
    }
    filteredNavigation.push(...navigation.filter((item) => ["/orders"].includes(item.href)))
  } else if (isSchool) {
    filteredNavigation = navigation.filter((item) =>
      ["/dashboard", "/branches"].includes(item.href),
    )
  } else if (isCentralSupervisor || isRegionalSupervisor) {
    filteredNavigation = navigation.filter((item) =>
      ["/dashboard", "/organizations", "/branches", "/schools", "/analytics"].includes(item.href),
    )
  } else if (isBranch) {
    filteredNavigation = navigation.filter((item) =>
      ["/dashboard", "/schools", "/products", "/requests"].includes(item.href),
    )
  }

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed left-4 top-4 z-50 lg:hidden"
        onClick={() => setCollapsed(!collapsed)}
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300",
          collapsed ? "w-16" : "w-64",
          "max-lg:translate-x-0",
          collapsed ? "max-lg:-translate-x-full" : "max-lg:translate-x-0",
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-sidebar-border">
          <Link href="/dashboard" className="flex flex-col gap-1 items-start py-2">
            <div className="flex items-center gap-2">
              <Package className="h-10 w-8 text-primary shrink-0" />
              {!collapsed && <span className="text-lg font-bold text-sidebar-foreground">MBGHub</span>}
            </div>
            {!collapsed && (
              <img
                src="https://agrojabar.com/log.png"
                alt="Agro Jabar"
                className="h-10 w-auto object-contain"
              />
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="hidden lg:flex text-sidebar-foreground hover:bg-sidebar-border"
            onClick={() => setCollapsed(!collapsed)}
          >
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {filteredNavigation.map((item) => {
              let isActive = pathname === item.href || pathname.startsWith(item.href + "/")

              // Special handling for roles that redirect from dashboard
              if (item.href === "/dashboard") {
                if (isOrganization && pathname.startsWith("/organizations")) isActive = true
                if (isBranch && pathname.startsWith("/branches"))
                  isActive = true
                if (isSupplier && pathname.startsWith("/suppliers") && !pathname.includes("/products")) isActive = true
              }

              return (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-border",
                    )}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    {!collapsed && <span>{item.name}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>

          <div className="my-4 px-4">
            <div className="border-t border-sidebar-border" />
          </div>

          <ul className="space-y-1 px-2">
            <li>
              <Link
                href="/settings"
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname === "/settings"
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-border",
                )}
              >
                <Settings className="h-5 w-5 shrink-0" />
                {!collapsed && <span>Pengaturan</span>}
              </Link>
            </li>

            {isAdmin &&
              adminNavigation.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-sidebar-foreground hover:bg-sidebar-border",
                      )}
                    >
                      <item.icon className="h-5 w-5 shrink-0" />
                      {!collapsed && <span>{item.name}</span>}
                    </Link>
                  </li>
                )
              })}
          </ul>
        </nav>

        {/* User section */}
        <div className="border-t border-sidebar-border p-4">
          <Button
            variant="ghost"
            size={collapsed ? "icon" : "default"}
            className={cn("text-sidebar-foreground hover:bg-sidebar-border", !collapsed && "w-full justify-start")}
            onClick={handleSignOut}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="ml-3">Keluar</span>}
          </Button>
        </div>
      </aside>
    </>
  )
}
