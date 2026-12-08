import Image from "next/image"
import { cn } from "@/lib/utils"

interface BrandProps {
  className?: string
  markClassName?: string
  textClassName?: string
  subtitle?: string
  onDark?: boolean
}

export function Brand({ className, markClassName, textClassName, subtitle, onDark = false }: BrandProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Image
        src="/logo-sppg.svg"
        alt="Portal SPPG"
        width={48}
        height={48}
        className={cn("h-8 w-8 shrink-0", markClassName)}
      />
      <div className="flex flex-col items-start leading-none">
        <span
          className={cn(
            "text-lg font-extrabold tracking-tight",
            onDark ? "text-sidebar-foreground" : "text-foreground",
            textClassName
          )}
        >
          Portal<span className={onDark ? "text-accent" : "text-primary"}>SPPG</span>
        </span>
        {subtitle && (
          <span className={cn("mt-1 text-[11px] font-medium", onDark ? "text-sidebar-foreground/60" : "text-muted-foreground")}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  )
}
