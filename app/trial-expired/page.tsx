import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock3 } from "lucide-react"

export default function TrialExpiredPage() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md border-border bg-card">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <Clock3 className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl text-foreground">Masa uji coba berakhir</CardTitle>
          <CardDescription className="text-muted-foreground">
            Uji coba gratis Anda sudah habis. Hubungi admin untuk melanjutkan langganan.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button asChild className="w-full">
            <Link href="/auth/login">Kembali ke halaman masuk</Link>
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Sudah berlangganan? Minta admin mengaktifkan paket pada akun Anda.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
