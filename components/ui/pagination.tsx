import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface PaginationProps {
    currentPage: number
    totalPages: number
    baseUrl: string
}

export function Pagination({ currentPage, totalPages, baseUrl }: PaginationProps) {
    const prevPage = currentPage > 1 ? currentPage - 1 : 1
    const nextPage = currentPage < totalPages ? currentPage + 1 : totalPages

    return (
        <div className="flex items-center justify-center gap-4 mt-8">
            <Button variant="outline" size="sm" disabled={currentPage <= 1} asChild={currentPage > 1}>
                {currentPage > 1 ? (
                    <Link href={`${baseUrl}?page=${prevPage}`}>
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Sebelumnya
                    </Link>
                ) : (
                    <span>
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Sebelumnya
                    </span>
                )}
            </Button>

            <span className="text-sm font-medium">
                Halaman {currentPage} dari {totalPages}
            </span>

            <Button variant="outline" size="sm" disabled={currentPage >= totalPages} asChild={currentPage < totalPages}>
                {currentPage < totalPages ? (
                    <Link href={`${baseUrl}?page=${nextPage}`}>
                        Selanjutnya
                        <ChevronRight className="ml-2 h-4 w-4" />
                    </Link>
                ) : (
                    <span>
                        Selanjutnya
                        <ChevronRight className="ml-2 h-4 w-4" />
                    </span>
                )}
            </Button>
        </div>
    )
}
