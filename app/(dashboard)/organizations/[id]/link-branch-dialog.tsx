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
import { Loader2, Plus, Check, ChevronsUpDown } from "lucide-react"
import { useRouter } from "next/navigation"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { linkBranch } from "./actions"
import { Branch } from "@/lib/types/database"

export function LinkBranchDialog({
    organizationId,
    unlinkedBranches,
    onSuccess,
}: {
    organizationId: string
    unlinkedBranches: Branch[]
    onSuccess?: () => void | Promise<void>
}) {
    const [open, setOpen] = useState(false)
    const [openCombobox, setOpenCombobox] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [branchId, setBranchId] = useState("")
    const router = useRouter()

    const linkBranchWithOrg = linkBranch.bind(null, organizationId)
    const [state, formAction, isPending] = useActionState(linkBranchWithOrg, null)

    useEffect(() => {
        if (state?.success) {
            setOpen(false)
            setBranchId("")
            setSearchQuery("")
            router.refresh()
            if (onSuccess) onSuccess()
        }
    }, [state, router, onSuccess])

    const filteredBranches = unlinkedBranches
        .filter((branch) =>
            branch.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (branch.city && branch.city.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        .slice(0, 10)

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="default" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Tautkan SPPG
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Tautkan SPPG ke Yayasan</DialogTitle>
                    <DialogDescription>
                        Pilih SPPG yang belum memiliki yayasan untuk ditautkan.
                    </DialogDescription>
                </DialogHeader>
                <form action={formAction} className="grid gap-4 py-4">
                    <input type="hidden" name="branchId" value={branchId} />

                    <div className="grid gap-2">
                        <Popover open={openCombobox} onOpenChange={setOpenCombobox} modal={true}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={openCombobox}
                                    className="w-full justify-between"
                                >
                                    {branchId
                                        ? unlinkedBranches.find((b) => b.id === branchId)?.name
                                        : "Pilih SPPG..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0" align="start" disablePortal={true}>
                                <div className="flex flex-col">
                                    <div className="flex items-center border-b px-3">
                                        <div className="mr-2 h-4 w-4 shrink-0 opacity-50">
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                width="24"
                                                height="24"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <circle cx="11" cy="11" r="8" />
                                                <path d="m21 21-4.3-4.3" />
                                            </svg>
                                        </div>
                                        <input
                                            className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                            placeholder="Cari SPPG..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                    <div className="max-h-[300px] overflow-y-auto p-1">
                                        {filteredBranches.length === 0 && (
                                            <div className="py-6 text-center text-sm text-muted-foreground">
                                                SPPG tidak ditemukan.
                                            </div>
                                        )}
                                        {filteredBranches.map((branch) => (
                                            <div
                                                key={branch.id}
                                                className={cn(
                                                    "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
                                                    branchId === branch.id ? "bg-accent text-accent-foreground" : ""
                                                )}
                                                onClick={() => {
                                                    setBranchId(branch.id === branchId ? "" : branch.id)
                                                    setOpenCombobox(false)
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        branchId === branch.id ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                {branch.name} {branch.city ? `(${branch.city})` : ''}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                    {state?.error && <div className="text-sm text-destructive">{state.error}</div>}
                    <DialogFooter>
                        <Button type="submit" disabled={isPending || !branchId}>
                            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Tautkan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
