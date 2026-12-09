import type React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Package, MapPin, BarChart3, ShieldCheck, Truck, Clock,
  UtensilsCrossed, ClipboardCheck, ArrowRight, CheckCircle2,
} from "lucide-react"

const FEATURES = [
  { icon: MapPin, title: "Rekomendasi Sadar Lokasi", description: "Cocokkan cabang SPPG dengan pemasok terdekat berdasarkan lokasi, waktu tunggu, dan radius pengiriman." },
  { icon: Package, title: "Manajemen Stok Dapur", description: "Pantau stok bahan basah dan kering, catat barang masuk-keluar, dan lakukan stok opname digital." },
  { icon: Truck, title: "Pelacakan Pesanan & Pengiriman", description: "Status pesanan terlihat dari pembuatan hingga tiba di dapur, lengkap dengan estimasi waktu sampai." },
  { icon: ClipboardCheck, title: "Absensi Petugas", description: "Kehadiran petugas dapur dan kurir tercatat rapi untuk laporan operasional harian." },
  { icon: ShieldCheck, title: "Jaminan Kualitas", description: "Catat kondisi pengiriman dan pemeriksaan kualitas agar standar kesegaran bahan tetap terjaga." },
  { icon: BarChart3, title: "Analisis Kinerja", description: "Ketepatan pengiriman, insiden kerusakan, dan keandalan pemasok terbaca dalam satu dasbor." },
]

const STEPS = [
  { title: "Daftarkan SPPG & pemasok", description: "Buat akun, lengkapi data cabang, sekolah penerima, dan katalog pemasok." },
  { title: "Pesan bahan terjadwal", description: "Sistem merekomendasikan pemasok terdekat dan mencatat kebutuhan bahan per menu." },
  { title: "Pantau sampai tersaji", description: "Pengiriman, stok, absensi, dan laporan kinerja terpantau real-time dari satu portal." },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Portal SPPG">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><UtensilsCrossed className="h-5 w-5" /></span>
            <span className="text-xl font-bold tracking-tight">Portal<span className="text-primary">SPPG</span></span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <Link href="#fitur" className="hover:text-foreground">Fitur</Link>
            <Link href="#cara-kerja" className="hover:text-foreground">Cara Kerja</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/auth/login" className="hidden sm:block"><Button variant="ghost" className="cursor-pointer">Masuk</Button></Link>
            <Link href="/auth/sign-up">
              <Button className="cursor-pointer">Daftar Sekarang <ArrowRight className="ml-1 h-4 w-4" /></Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_50%_-10%,oklch(0.85_0.10_258/0.40),transparent)]" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-24 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <UtensilsCrossed className="h-3.5 w-3.5" /> Platform Operasional SPPG
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Kelola operasional <span className="text-primary">SPPG</span> dalam satu portal.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground text-pretty">
              Pemasok, stok dapur, pesanan, pengiriman, dan absensi petugas — rekomendasi sadar lokasi,
              pelacakan real-time, dan laporan kinerja untuk setiap cabang.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/auth/sign-up" className="w-full sm:w-auto">
                <Button size="lg" className="h-12 w-full cursor-pointer px-8 sm:w-auto">Mulai Uji Coba Gratis</Button>
              </Link>
              <Link href="#fitur" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="h-12 w-full cursor-pointer px-8 sm:w-auto">Pelajari Fitur</Button>
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Uji coba 14 hari · Tanpa kartu kredit</p>
          </div>

          <div className="mx-auto mt-14 grid max-w-4xl gap-3 sm:grid-cols-3">
            {[
              { icon: UtensilsCrossed, title: "Dapur & Menu", desc: "Resep, item menu, kebutuhan bahan" },
              { icon: Truck, title: "Pemasok", desc: "Katalog, harga, dan pengiriman" },
              { icon: ClipboardCheck, title: "Petugas", desc: "Absensi, stok opname, dan laporan" },
            ].map((c) => (
              <div key={c.title} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <c.icon className="h-5 w-5" />
                </span>
                <h2 className="mt-3 font-semibold">{c.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="fitur" className="border-y border-border/60 bg-card py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Semua yang dibutuhkan SPPG Anda</h2>
            <p className="mt-4 text-lg text-muted-foreground">Dirancang untuk Satuan Pelayanan Pemenuhan Gizi di seluruh Indonesia.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border border-border bg-background p-6 transition-shadow hover:shadow-md">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <f.icon className="h-6 w-6" />
                </span>
                <h3 className="mb-2 mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="text-muted-foreground">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="cara-kerja" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Cara kerja</h2>
            <p className="mt-4 text-lg text-muted-foreground">Tiga langkah dari pendaftaran sampai laporan.</p>
          </div>
          <ol className="grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-border bg-card p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
                <h3 className="mb-2 mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="text-muted-foreground">{s.description}</p>
              </li>
            ))}
          </ol>
          <ul className="mx-auto mt-12 grid max-w-3xl gap-3 text-sm font-medium sm:grid-cols-2">
            {["Multi-cabang: banyak SPPG, satu portal", "Berbasis peran: admin, cabang, pemasok, sekolah", "Stok & pesanan real-time", "Laporan siap untuk pengawasan"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-primary py-20 text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Siap modernisasi operasional SPPG Anda?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-primary-foreground/85">
            Daftar hari ini dan mulai kelola dapur, pemasok, dan petugas dalam satu portal.
          </p>
          <Link href="/auth/sign-up" className="mt-8 inline-block">
            <Button size="lg" variant="secondary" className="h-12 cursor-pointer px-8">Mulai Uji Coba Gratis</Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-border py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><UtensilsCrossed className="h-4 w-4" /></span>
              <span className="font-bold">Portal<span className="text-primary">SPPG</span></span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Platform operasional Satuan Pelayanan Pemenuhan Gizi (SPPG).</p>
          </div>
          <nav className="text-sm" aria-label="Produk">
            <p className="font-semibold">Produk</p>
            <ul className="mt-3 space-y-2 text-muted-foreground">
              <li><Link href="#fitur" className="hover:text-foreground">Fitur</Link></li>
              <li><Link href="#cara-kerja" className="hover:text-foreground">Cara Kerja</Link></li>
              <li><Link href="/auth/sign-up" className="hover:text-foreground">Uji Coba Gratis</Link></li>
            </ul>
          </nav>
          <nav className="text-sm" aria-label="Akun">
            <p className="font-semibold">Akun</p>
            <ul className="mt-3 space-y-2 text-muted-foreground">
              <li><Link href="/auth/login" className="hover:text-foreground">Masuk</Link></li>
              <li><Link href="/auth/sign-up" className="hover:text-foreground">Daftar</Link></li>
              <li><Link href="/auth/forgot-password" className="hover:text-foreground">Lupa Kata Sandi</Link></li>
            </ul>
          </nav>
        </div>
        <p className="mx-auto mt-10 max-w-7xl px-4 text-sm text-muted-foreground sm:px-6 lg:px-8">
          © 2026 Portal SPPG. Hak cipta dilindungi undang-undang.
        </p>
      </footer>
    </div>
  )
}
