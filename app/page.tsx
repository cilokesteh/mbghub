import type React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Package, MapPin, BarChart3, ShieldCheck, Truck, Clock } from "lucide-react"
import Image from "next/image"
import { BackgroundSlider } from "@/components/background-slider"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between">
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-2">
                <Image src="/logo.png" alt="Agro Jabar" width={10} height={10} className="h-7 w-7 text-primary" />
                <span className="text-xl font-bold text-foreground">MBGHub</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/auth/login">
                <Button variant="ghost">Masuk</Button>
              </Link>
              <Link href="/auth/sign-up">
                <Button>Mulai</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <BackgroundSlider />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl text-balance">
              Manajemen Pemasok Cerdas untuk <span className="text-primary">Operasional Multi-Cabang</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-200 text-pretty">
              Rekomendasi sadar lokasi, pelacakan real-time, dan analisis kinerja. Kurangi kerusakan, pastikan pengiriman tepat waktu,
              dan sederhanakan pengadaan di seluruh lokasi Anda.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Link href="/auth/sign-up">
                <Button size="lg" className="h-12 px-8">
                  Mulai Uji Coba Gratis
                </Button>
              </Link>
              <Link href="#features">
                <Button size="lg" variant="outline" className="h-12 px-8 bg-transparent text-white border-white hover:bg-white/10 hover:text-white">
                  Pelajari Lebih Lanjut
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-card">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl">Semua yang Anda Butuhkan untuk Mengelola Pemasok</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Dirancang khusus untuk grup restoran dan bisnis multi-lokasi
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<MapPin className="h-6 w-6" />}
              title="Rekomendasi Sadar Lokasi"
              description="Cocokkan cabang secara otomatis dengan pemasok terdekat terbaik berdasarkan lokasi, waktu tunggu, dan radius pengiriman."
            />
            <FeatureCard
              icon={<BarChart3 className="h-6 w-6" />}
              title="Analisis Kinerja"
              description="Lacak tingkat pengiriman tepat waktu, insiden kerusakan, dan keandalan pemasok dengan dasbor terperinci."
            />
            <FeatureCard
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Jaminan Kualitas"
              description="Catat kondisi pengiriman, pelacakan suhu, dan pemeriksaan kualitas untuk memastikan standar kesegaran."
            />
            <FeatureCard
              icon={<Truck className="h-6 w-6" />}
              title="Pelacakan Pesanan"
              description="Visibilitas status pesanan secara real-time dari pembuatan hingga pengiriman dengan prediksi ETA."
            />
            <FeatureCard
              icon={<Clock className="h-6 w-6" />}
              title="Optimasi Waktu Tunggu"
              description="Penjadwalan cerdas mempertimbangkan skor ketahanan dan waktu tunggu pemasok untuk mencegah kerusakan."
            />
            <FeatureCard
              icon={<Package className="h-6 w-6" />}
              title="Katalog Terpusat"
              description="Kelola produk, harga, dan penawaran pemasok dalam satu sistem terpadu di seluruh cabang."
            />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <StatCard value="35%" label="Pengurangan Kerusakan" />
            <StatCard value="92%" label="Tingkat Pengiriman Tepat Waktu" />
            <StatCard value="2.5x" label="Pengadaan Lebih Cepat" />
            <StatCard value="500+" label="Pemasok Aktif" />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-primary-foreground sm:text-4xl">
            Siap Mengubah Rantai Pasok Anda?
          </h2>
          <p className="mt-4 text-lg text-primary-foreground/80">
            Bergabunglah dengan ratusan grup restoran yang sudah menggunakan MBGHub
          </p>
          <div className="mt-8">
            <Link href="/auth/sign-up">
              <Button size="lg" variant="secondary" className="h-12 px-8">
                Mulai Gratis
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex flex-col items-start gap-2">
              <div className="flex items-center gap-2">
                <Package className="h-6 w-6 text-primary" />
                <span className="font-semibold text-foreground">MBGHub</span>
              </div>
              <Image
                src="https://agrojabar.com/log.png"
                alt="Agro Jabar"
                width={80}
                height={32}
                className="h-8 w-auto object-contain"
              />
            </div>
            <p className="text-sm text-muted-foreground">© 2025 MBGHub. Hak cipta dilindungi undang-undang.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-6">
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
      <div className="text-4xl font-bold text-primary">{value}</div>
      <div className="mt-2 text-muted-foreground">{label}</div>
    </div>
  )
}
