"use client"

import { useEffect, useState } from "react"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export function MobileAlert() {
    const [isOpen, setIsOpen] = useState(false)

    useEffect(() => {
        const hasSeenAlert = sessionStorage.getItem("hasSeenMobileAlert")
        const isMobileOrTablet = window.innerWidth < 1024 // Adjust breakpoint as needed (1024px is standard for lg)

        if (!hasSeenAlert && isMobileOrTablet) {
            setIsOpen(true)
            sessionStorage.setItem("hasSeenMobileAlert", "true")
        }
    }, [])

    return (
        <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Pemberitahuan</AlertDialogTitle>
                    <AlertDialogDescription>
                        Untuk pengalaman terbaik, website ini sebaiknya dibuka menggunakan Desktop (PC/Laptop).
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={() => setIsOpen(false)}>
                        Mengerti
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
