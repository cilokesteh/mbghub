import type React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Package, MapPin, BarChart3, ShieldCheck, Truck, Clock } from "lucide-react"
import Image from "next/image"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-22 items-center justify-between">
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-2">
                <Package className="h-8 w-8 text-primary" />
                <span className="text-xl font-bold text-foreground">MBGHub</span>
              </div>
              <Image
                src="https://agrojabar.com/log.png"
                alt="Agro Jabar"
                width={100}
                height={40}
                className="mt-1 h-9 w-auto object-contain"
              />
            </div>
            <div className="flex items-center gap-4">
              <Link href="/auth/login">
                <Button variant="ghost">Login</Button>
              </Link>
              <Link href="/auth/sign-up">
                <Button>Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 lg:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl text-balance">
              Smart Supplier Management for <span className="text-primary">Multi-Branch Operations</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground text-pretty">
              Geo-aware recommendations, real-time tracking, and performance analytics. Reduce spoilage, ensure on-time
              deliveries, and streamline procurement across all your locations.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Link href="/auth/sign-up">
                <Button size="lg" className="h-12 px-8">
                  Start Free Trial
                </Button>
              </Link>
              <Link href="#features">
                <Button size="lg" variant="outline" className="h-12 px-8 bg-transparent">
                  Learn More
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
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl">Everything You Need to Manage Suppliers</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Purpose-built for restaurant groups and multi-location businesses
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<MapPin className="h-6 w-6" />}
              title="Geo-Aware Recommendations"
              description="Automatically match branches with the best nearby suppliers based on location, lead time, and delivery radius."
            />
            <FeatureCard
              icon={<BarChart3 className="h-6 w-6" />}
              title="Performance Analytics"
              description="Track on-time delivery rates, spoilage incidents, and supplier reliability with detailed dashboards."
            />
            <FeatureCard
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Quality Assurance"
              description="Record delivery conditions, temperature tracking, and quality checks to ensure freshness standards."
            />
            <FeatureCard
              icon={<Truck className="h-6 w-6" />}
              title="Order Tracking"
              description="Real-time visibility into order status from creation to delivery with ETA predictions."
            />
            <FeatureCard
              icon={<Clock className="h-6 w-6" />}
              title="Lead Time Optimization"
              description="Smart scheduling considers perishability scores and supplier lead times to prevent spoilage."
            />
            <FeatureCard
              icon={<Package className="h-6 w-6" />}
              title="Centralized Catalog"
              description="Manage products, pricing, and supplier offerings in one unified system across all branches."
            />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <StatCard value="35%" label="Reduction in Spoilage" />
            <StatCard value="92%" label="On-Time Delivery Rate" />
            <StatCard value="2.5x" label="Faster Procurement" />
            <StatCard value="500+" label="Active Suppliers" />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-primary-foreground sm:text-4xl">
            Ready to Transform Your Supply Chain?
          </h2>
          <p className="mt-4 text-lg text-primary-foreground/80">
            Join hundreds of restaurant groups already using MBGHub
          </p>
          <div className="mt-8">
            <Link href="/auth/sign-up">
              <Button size="lg" variant="secondary" className="h-12 px-8">
                Get Started for Free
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
            <p className="text-sm text-muted-foreground">© 2025 MBGHub. All rights reserved.</p>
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
