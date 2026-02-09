"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"

interface BackButtonProps {
    className?: string
    iconSize?: string // e.g. "h-4 w-4" or "h-5 w-5"
}

export function BackButton({ className, iconSize = "h-5 w-5" }: BackButtonProps) {
    const router = useRouter()

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className={className}
        >
            <ArrowLeft className={cn(iconSize)} />
        </Button>
    )
}
