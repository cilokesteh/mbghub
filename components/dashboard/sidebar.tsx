"use client"

import Link from "next/link"
import Image from "next/image"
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
  X,
  Users,
  Box,
  School,
  UserCog,
  PackageOpen,
  ChefHat,
  MapPin,
  ClipboardCheck,
  BookOpen,
  Laptop,
  Clock,
  Banknote,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import { signOut } from "./actions"
import type { Profile } from "@/lib/types/database"

interface SidebarProps {
  user: Profile | null
  supplierId?: string | null
  branchRole?: string | null
}

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Yayasan", href: "/organizations", icon: Landmark },
  { name: "SPPG", href: "/branches", icon: Building2 },
  { name: "Sekolah", href: "/schools", icon: School },
  { name: "Siswa", href: "/students", icon: Users },
  { name: "Pemasok", href: "/suppliers", icon: Truck },
  { name: "Produk", href: "/products", icon: Box },
  { name: "Resep", href: "/recipes", icon: BookOpen },
  { name: "Produksi", href: "/menus", icon: ChefHat },
  { name: "Permintaan", href: "/requests", icon: ClipboardList },
  { name: "Pesanan", href: "/orders", icon: ShoppingCart },
  { name: "Stok Opname", href: "/stock-opname", icon: PackageOpen },
  { name: "Armada", href: "/vehicles", icon: Truck },
  { name: "Aset", href: "/assets", icon: Laptop },
  { name: "Distribusi", href: "/deliveries", icon: MapPin },
  { name: "Tinjauan", href: "/confirmations", icon: ClipboardCheck },
  { name: "Karyawan", href: "/staff", icon: UserCog },
  { name: "Kehadiran", href: "/attendances", icon: Clock },
  { name: "Penggajian", href: "/payroll", icon: Banknote },
  { name: "Analisis", href: "/analytics", icon: BarChart3 },
]

const adminNavigation = [
  { name: "Pengguna", href: "/users", icon: Users },
]

export function Sidebar({ user, supplierId, branchRole }: SidebarProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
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
      ["/dashboard", "/branches", "/schools", "/suppliers", "/products", "/recipes", "/menus", "/vehicles", "/assets", "/requests", "/orders", "/deliveries", "/stock-opname", "/staff", "/attendances", "/payroll"].includes(item.href),
    )
  } else if (isSupplier) {
    filteredNavigation = navigation.filter((item) => ["/dashboard"].includes(item.href))
    if (supplierId) {
      filteredNavigation.push({ name: "Kelola Produk", href: `/suppliers/${supplierId}/products`, icon: Package })
    }
    filteredNavigation.push(...navigation.filter((item) => ["/orders", "/staff"].includes(item.href)))
  } else if (isSchool) {
    filteredNavigation = navigation.filter((item) =>
      ["/dashboard", "/confirmations", "/staff", "/attendances", "/students"].includes(item.href),
    )
  } else if (isBranch) {
    if (branchRole && branchRole !== "owner") {
      filteredNavigation = navigation.filter((item) =>
        ["/attendances"].includes(item.href)
      )
    } else {
      filteredNavigation = navigation.filter((item) =>
        ["/dashboard", "/schools", "/products", "/recipes", "/menus", "/vehicles", "/assets", "/requests", "/orders", "/deliveries", "/stock-opname", "/staff", "/attendances", "/payroll"].includes(item.href),
      )
    }
  } else if (isCentralSupervisor || isRegionalSupervisor) {
    filteredNavigation = navigation.filter((item) =>
      ["/dashboard", "/organizations", "/branches", "/schools", "/suppliers", "/menus", "/assets", "/deliveries", "/stock-opname", "/analytics", "/payroll", "/students"].includes(item.href),
    )
  }

  return (
    <>
      {/* Mobile menu button */}
      {!mobileOpen && (
        <Button
          variant="ghost"
          size="icon"
          className="fixed left-4 top-4 z-50 lg:hidden"
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </Button>
      )}

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300",
          collapsed ? "lg:w-16" : "lg:w-64",
          "w-64", // Always w-64 on mobile when visible
          mobileOpen ? "max-lg:translate-x-0" : "max-lg:-translate-x-full",
          "lg:translate-x-0" // Always visible on desktop
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-sidebar-border">
          <Link href="#" className="flex flex-col gap-1 items-start py-2" onClick={() => setMobileOpen(false)}>
            <div className="flex items-center gap-2">
              <Image src="/logo-dn.svg" alt="Dapur Nusantara" width={48} height={48} className="h-7 w-7" />
              <span className={cn("text-lg font-extrabold tracking-tight text-sidebar-foreground", collapsed && "lg:hidden")}>Dapur<span className="text-accent">Nusantara</span></span>
            </div>
          </Link>
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:flex text-sidebar-foreground hover:bg-sidebar-border"
              onClick={() => setCollapsed(!collapsed)}
            >
              <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-sidebar-foreground hover:bg-sidebar-border"
              onClick={() => setMobileOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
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
                    <span className={cn(collapsed && "lg:hidden")}>{item.name}</span>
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
                <span className={cn(collapsed && "lg:hidden")}>Pengaturan</span>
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
                      <span className={cn(collapsed && "lg:hidden")}>{item.name}</span>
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
            <span className={cn("ml-3", collapsed && "lg:hidden")}>Keluar</span>
          </Button>
        </div>
      </aside>
    </>
  )
}
