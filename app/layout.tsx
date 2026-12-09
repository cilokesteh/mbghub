import type React from "react"
import type { Metadata, Viewport } from "next"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { Toaster } from "@/components/ui/toaster"
import "./globals.css"


export const metadata: Metadata = {
  metadataBase: new URL("https://mbghub.cilokesteh.workers.dev"),
  title: {
    default: "Portal SPPG — Platform Operasional SPPG",
    template: "%s | Portal SPPG",
  },
  description: "Portal operasional SPPG: kelola pemasok, stok dapur, pesanan, pengiriman, dan absensi petugas di seluruh cabang.",
  openGraph: {
    title: "Portal SPPG — Platform Operasional SPPG",
    description: "Kelola pemasok, stok dapur, pesanan, dan absensi petugas dalam satu portal.",
    type: "website",
    locale: "id_ID",
    siteName: "Portal SPPG",
  },
  twitter: { card: "summary_large_image" },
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
  themeColor: "#1463d8",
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
      <body className="font-sans antialiased">
        <ThemeProvider defaultTheme="system" storageKey="supplylink-theme">
          {children}
          <Toaster />
          <SonnerToaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
