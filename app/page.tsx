import type React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Brand } from "@/components/brand"
import {
  ClipboardList,
  MapPin,
  BarChart3,
  ShieldCheck,
  Truck,
  UtensilsCrossed,
  ArrowRight,
  Clock,
  Package,
} from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Brand />
            <div className="flex items-center gap-3">
              <Link href="/auth/login" className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:block">
                Masuk
              </Link>
              <Link href="/auth/sign-up">
                <Button className="cursor-pointer">
                  Daftar Sekarang <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,var(--secondary),transparent)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-5 rounded-full px-3 py-1 text-xs font-semibold">
              Platform Operasional SPPG
            </Badge>
            <h1 className="text-balance text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Kelola operasional{" "}
              <span className="text-primary">SPPG</span> dalam satu portal.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground">
              Kelola pemasok, stok dapur, pesanan, dan absensi petugas. Rekomendasi sadar lokasi,
              pelacakan pengiriman, dan laporan kinerja untuk setiap cabang SPPG Anda.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/auth/sign-up" className="w-full sm:w-auto">
                <Button size="lg" className="h-12 w-full cursor-pointer px-8 sm:w-auto">
                  Mulai Uji Coba Gratis
                </Button>
              </Link>
              <Link href="#fitur" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="h-12 w-full cursor-pointer px-8 sm:w-auto">
                  Pelajari Fitur
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Uji coba 14 hari · Tanpa kartu kredit</p>
          </div>

          {/* Preview strip */}
          <div className="mx-auto mt-16 grid max-w-4xl gap-4 sm:grid-cols-3">
            {[
              { icon: <UtensilsCrossed className="h-5 w-5" />, title: "Dapur & Menu", desc: "Resep, item menu, dan kebutuhan bahan" },
              { icon: <Truck className="h-5 w-5" />, title: "Pemasok", desc: "Katalog, harga, dan pengiriman" },
              { icon: <ClipboardList className="h-5 w-5" />, title: "Petugas", desc: "Absensi, stok opname, dan laporan" },
            ].map((f) => (
              <div key={f.title} className="rounded-xl border border-border bg-card p-5 text-left shadow-sm">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="border-t border-border bg-card py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Semua yang dibutuhkan SPPG Anda
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Dirancang untuk Satuan Pelayanan Pemenuhan Gizi di seluruh Indonesia
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<MapPin className="h-6 w-6" />}
              title="Rekomendasi Sadar Lokasi"
              description="Cocokkan cabang SPPG dengan pemasok terdekat berdasarkan lokasi, waktu tunggu, dan radius pengiriman."
            />
            <FeatureCard
              icon={<Package className="h-6 w-6" />}
              title="Manajemen Stok Dapur"
              description="Pantau stok bahan basah dan kering, catat barang masuk-keluar, dan lakukan stok opname digital."
            />
            <FeatureCard
              icon={<BarChart3 className="h-6 w-6" />}
              title="Analisis Kinerja"
              description="Lacak ketepatan pengiriman, insiden kerusakan, dan keandalan pemasok lewat dasbor terperinci."
            />
            <FeatureCard
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Jaminan Kualitas"
              description="Catat kondisi pengiriman, pelacakan suhu, dan pemeriksaan kualitas untuk menjaga standar kesegaran bahan."
            />
            <FeatureCard
              icon={<Truck className="h-6 w-6" />}
              title="Pelacakan Pesanan"
              description="Visibilitas status pesanan dari pembuatan hingga pengiriman dengan estimasi waktu tiba."
            />
            <FeatureCard
              icon={<Clock className="h-6 w-6" />}
              title="Absensi Petugas"
              description="Absensi berfoto dengan titik GPS untuk memastikan kehadiran petugas dapur dan kurir di lokasi."
            />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <StatCard value="14 hari" label="Uji coba gratis" />
            <StatCard value="Multi-cabang" label="Banyak SPPG, satu portal" />
            <StatCard value="Real-time" label="Stok & pesanan" />
            <StatCard value="Berbasis peran" label="Admin, cabang, pemasok, sekolah" />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center shadow-lg sm:px-12">
            <h2 className="text-3xl font-extrabold tracking-tight text-primary-foreground sm:text-4xl">
              Siap modernisasi operasional SPPG Anda?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-primary-foreground/80">
              Daftar hari ini dan mulai kelola dapur, pemasok, dan petugas dalam satu portal.
            </p>
            <div className="mt-8">
              <Link href="/auth/sign-up">
                <Button size="lg" variant="secondary" className="h-12 cursor-pointer px-8">
                  Mulai Uji Coba Gratis
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:px-6 md:flex-row lg:px-8">
          <Brand />
          <p className="text-sm text-muted-foreground">© 2026 Portal SPPG. Hak cipta dilindungi undang-undang.</p>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="group rounded-xl border border-border bg-background p-6 transition-shadow hover:shadow-md">
      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  )
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center">
      <div className="text-3xl font-extrabold text-primary">{value}</div>
      <div className="mt-2 text-muted-foreground">{label}</div>
    </div>
  )
}
