"use client"

import { useState, useActionState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Loader2, Unlink } from "lucide-react"
import { useRouter } from "next/navigation"
import { unlinkSchool } from "./actions"

export function UnlinkSchoolDialog({
    schoolId,
    schoolName,
    onSuccess,
}: {
    schoolId: string
    schoolName: string
    onSuccess?: () => void | Promise<void>
}) {
    const [open, setOpen] = useState(false)
    const router = useRouter()

    const unlinkAction = unlinkSchool.bind(null, schoolId)
    const [state, formAction, isPending] = useActionState(unlinkAction, null)

    useEffect(() => {
        if (state?.success) {
            setOpen(false)
            router.refresh()
            if (onSuccess) onSuccess()
        }
    }, [state, router, onSuccess])

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive/90 hover:bg-destructive/10" title="Hapus Tautan">
                    <Unlink className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Hapus Tautan Sekolah</DialogTitle>
                    <DialogDescription>
                        Anda yakin ingin menghapus tautan <strong>{schoolName}</strong> dari cabang ini? Sekolah tidak akan dihapus, hanya dilepaskan dari cabang.
                    </DialogDescription>
                </DialogHeader>
                <form action={formAction} className="pt-4">
                    {state?.error && <div className="text-sm text-destructive mb-4">{state.error}</div>}
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
                            Batal
                        </Button>
                        <Button type="submit" variant="destructive" disabled={isPending}>
                            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Hapus Tautan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
