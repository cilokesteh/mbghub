import type React from "react"
import type { Metadata, Viewport } from "next"
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { Toaster } from "@/components/ui/toaster"
import "./globals.css"

const _sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" })
const _mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" })

export const metadata: Metadata = {
  title: "Portal SPPG - Platform Operasional Satuan Pelayanan Pemenuhan Gizi",
  description: "Portal operasional SPPG: kelola pemasok, stok dapur, pesanan, dan absensi petugas di seluruh cabang.",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id">
      <body className={`${_sans.variable} ${_mono.variable} font-sans antialiased`}>
        <ThemeProvider defaultTheme="system" storageKey="supplylink-theme">
          {children}
          <Toaster />
          <SonnerToaster />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
