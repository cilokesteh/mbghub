"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { useState } from "react"
import { Loader2, ArrowLeft, CheckCircle } from "lucide-react"
import Image from "next/image"
import { forgotPassword } from "./actions"

export default function ForgotPasswordPage() {
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const handleReset = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setIsLoading(true)
        setError(null)
        setSuccess(null)

        const formData = new FormData(event.currentTarget)
        const result = await forgotPassword(formData)

        if (result?.error) {
            setError(result.error)
        } else if (result?.success) {
            setSuccess(result.success)
        }

        setIsLoading(false)
    }

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-background p-6 md:p-10">
            <div className="w-full max-w-md">
                <div className="flex flex-col gap-6">
                    {/* Logo */}
                    <div className="flex flex-col items-center justify-center gap-2 mb-4">
                        <div className="flex items-center gap-2">
                            <Image src="/logo.png" alt="Portal SPPG" width={10} height={10} className="h-7 w-7 text-primary" />
                            <span className="text-2xl font-bold text-foreground">Portal SPPG</span>
                        </div>
                    </div>

                    <Card className="border-border bg-card">
                        <CardHeader className="text-center">
                            <CardTitle className="text-2xl text-foreground">Lupa Kata Sandi?</CardTitle>
                            <CardDescription className="text-muted-foreground">
                                Masukkan email Anda dan kami akan mengirimkan tautan untuk mengatur ulang kata sandi Anda.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {success ? (
                                <div className="flex flex-col items-center gap-4 py-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                                        <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                                    </div>
                                    <p className="text-center text-sm text-foreground">
                                        Kami telah mengirimkan tautan pengaturan ulang kata sandi ke email Anda. Silakan periksa kotak masuk Anda.
                                    </p>
                                    <Button asChild className="w-full mt-4">
                                        <Link href="/auth/login">Kembali ke Masuk</Link>
                                    </Button>
                                </div>
                            ) : (
                                <form onSubmit={handleReset}>
                                    <div className="flex flex-col gap-4">
                                        <div className="grid gap-2">
                                            <Label htmlFor="email" className="text-foreground">
                                                Email
                                            </Label>
                                            <Input
                                                id="email"
                                                name="email"
                                                type="email"
                                                placeholder="name@company.com"
                                                required
                                                className="bg-background border-input"
                                            />
                                        </div>
                                        {error && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
                                        <Button type="submit" className="w-full" disabled={isLoading}>
                                            {isLoading ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Mengirim...
                                                </>
                                            ) : (
                                                "Kirim Tautan"
                                            )}
                                        </Button>
                                    </div>
                                    <div className="mt-6 text-center text-sm">
                                        <Link href="/auth/login" className="flex items-center justify-center gap-1 text-muted-foreground hover:text-primary">
                                            <ArrowLeft className="h-3 w-3" />
                                            Kembali ke Masuk
                                        </Link>
                                    </div>
                                </form>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
