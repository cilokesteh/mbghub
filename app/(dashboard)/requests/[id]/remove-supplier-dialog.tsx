"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Loader2, Trash2 } from "lucide-react"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { removeSupplier } from "./actions"

export function RemoveSupplierDialog({
    purchaseItemId,
    onSuccess
}: {
    purchaseItemId: string
    onSuccess?: () => void
}) {
    const [open, setOpen] = useState(false)
    const [isRemoving, setIsRemoving] = useState(false)
    const router = useRouter()

    const handleRemove = async (e: React.MouseEvent) => {
        e.preventDefault()
        setIsRemoving(true)
        const res = await removeSupplier(purchaseItemId)

        if (res && 'error' in res) {
            alert(res.error)
        } else {
            setOpen(false)
            router.refresh()
            if (onSuccess) onSuccess()
        }
        setIsRemoving(false)
    }

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    title="Hapus Pemasok"
                    className="text-destructive hover:text-destructive cursor-pointer"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Hapus Pemasok</AlertDialogTitle>
                    <AlertDialogDescription>
                        Apakah Anda yakin ingin menghapus pemasok dari produk ini?
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isRemoving}>Batal</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleRemove}
                        className="bg-destructive hover:bg-destructive/90"
                        disabled={isRemoving}
                    >
                        {isRemoving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Hapus"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
