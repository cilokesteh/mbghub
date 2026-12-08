import { Badge } from "@/components/ui/badge"

interface PlanBadgeProps {
  plan?: string | null
  trialEndsAt?: string | null
}

export function PlanBadge({ plan, trialEndsAt }: PlanBadgeProps) {
  const now = Date.now()
  const ends = trialEndsAt ? new Date(trialEndsAt).getTime() : null
  const expired = ends !== null && ends < now
  const daysLeft = ends !== null ? Math.ceil((ends - now) / 86_400_000) : null

  if (plan === "active") {
    return <Badge className="bg-green-600 hover:bg-green-600">Aktif</Badge>
  }
  if (plan === "suspended") {
    return <Badge variant="destructive">Ditangguhkan</Badge>
  }
  if (plan === "expired" || (plan === "trial" && expired)) {
    return <Badge variant="outline" className="border-destructive text-destructive">Kedaluwarsa</Badge>
  }
  if (plan === "trial") {
    return (
      <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200">
        Trial{daysLeft !== null ? ` · ${Math.max(daysLeft, 0)}h` : ""}
      </Badge>
    )
  }
  return <Badge variant="outline">-</Badge>
}
