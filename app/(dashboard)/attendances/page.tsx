"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { clockIn, clockOut, getTodayAttendance } from "@/app/(dashboard)/attendances/actions"
import { Camera, MapPin, Loader2, LogIn, LogOut } from "lucide-react"

export default function AttendancesPage() {
    const [stream, setStream] = useState<MediaStream | null>(null)
    const [loading, setLoading] = useState(true)
    const [processing, setProcessing] = useState(false)
    const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
    const [locationError, setLocationError] = useState<string | null>(null)
    const [todayAttendance, setTodayAttendance] = useState<any>(null)
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const { toast } = useToast()

    const stopCamera = useCallback(() => {
        if (stream) {
            stream.getTracks().forEach((track) => track.stop());
            setStream(null);
        }
    }, [stream]);

    const fetchAttendance = useCallback(async () => {
        const res = await getTodayAttendance()
        if (res.success) {
            setTodayAttendance(res.data)
        }
        setLoading(false)
    }, [])

    useEffect(() => {
        fetchAttendance()
        return () => stopCamera()
    }, [fetchAttendance, stopCamera])

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user" },
                audio: false
            })
            setStream(mediaStream)
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream
            }
        } catch (err) {
            console.error("Error accessing camera:", err)
            toast({
                title: "Akses Kamera Ditolak",
                description: "Mohon izinkan akses kamera untuk melakukan absensi.",
                variant: "destructive"
            })
        }
    }

    const captureLocation = (): Promise<{ lat: number; lng: number }> => {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error("Geolokasi tidak didukung oleh browser Anda"))
            } else {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const coords = {
                            lat: position.coords.latitude,
                            lng: position.coords.longitude
                        }
                        setLocation(coords)
                        setLocationError(null)
                        resolve(coords)
                    },
                    (error) => {
                        setLocationError("Mohon aktifkan layanan lokasi untuk melakukan absensi.")
                        reject(error)
                    },
                    { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
                )
            }
        })
    }

    const capturePhoto = (): string | null => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current
            const canvas = canvasRef.current
            const context = canvas.getContext("2d")

            if (context) {
                // Set canvas to match video aspect ratio (downscaled for storage)
                canvas.width = 480
                canvas.height = (video.videoHeight / video.videoWidth) * 480

                context.drawImage(video, 0, 0, canvas.width, canvas.height)
                return canvas.toDataURL("image/jpeg", 0.8) // Export as JPG
            }
        }
        return null
    }

    const handleAttendance = async (type: "in" | "out") => {
        try {
            setProcessing(true)

            // Get Location
            let coords = location;
            if (!coords) {
                coords = await captureLocation()
            }

            const photoBase64 = capturePhoto()

            if (!photoBase64) {
                throw new Error("Gagal mengambil foto. Pastikan kamera aktif.")
            }

            let res;
            if (type === "in") {
                res = await clockIn(photoBase64, coords.lat, coords.lng)
            } else {
                if (!todayAttendance?.id) throw new Error("Catatan kehadiran hari ini tidak ditemukan.")
                res = await clockOut(todayAttendance.id, photoBase64, coords.lat, coords.lng)
            }

            if (res.success) {
                toast({
                    title: `Absen ${type === "in" ? "Masuk" : "Keluar"} Berhasil!`,
                    description: `Waktu tercatat secara aman pada pukul ${new Date().toLocaleTimeString('id-ID')}`,
                })
                fetchAttendance()
                stopCamera()
            } else {
                throw new Error(res.error)
            }

        } catch (error: any) {
            toast({
                title: "Otentikasi Gagal",
                description: error.message || "Terdapat kesalahan selama verifikasi",
                variant: "destructive"
            })
        } finally {
            setProcessing(false)
        }
    }


    if (loading) {
        return <div className="flex h-[400px] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
    }

    const isCheckedIn = !!todayAttendance
    const isCheckedOut = !!todayAttendance?.check_out_time

    return (
        <div className="container mx-auto max-w-lg p-4 space-y-6">

            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Waktu & Kehadiran</h1>
                <p className="text-muted-foreground">Amankan absensi harian Anda dengan foto langsung dan lokasi</p>
            </div>

            <Card className="shadow-lg border-primary/20">
                <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                        <span>{isCheckedOut ? "Shift Selesai" : (isCheckedIn ? "Shift Aktif" : "Mulai Shift")}</span>
                        <span className="text-sm font-normal text-muted-foreground">
                            {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                    </CardTitle>
                    <CardDescription>
                        {isCheckedOut
                            ? "Anda telah menyelesaikan shift kerja untuk hari ini. Selamat beristirahat!"
                            : (isCheckedIn ? `Anda telah absen masuk pada pukul ${new Date(todayAttendance.check_in_time).toLocaleTimeString('id-ID')}` : "Mohon verifikasikan kehadiran untuk memulai shift kerja.")}
                    </CardDescription>
                </CardHeader>

                {!isCheckedOut && (
                    <CardContent className="space-y-4">
                        {/* Camera Viewfinder */}
                        <div className="relative rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 aspect-[4/3] flex items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700">
                            {!stream ? (
                                <div className="text-center p-6 space-y-2">
                                    <Camera className="w-12 h-12 mx-auto text-slate-400" />
                                    <p className="text-sm text-slate-500">Akses kamera diperlukan bagi verifikasi absensi</p>
                                    <Button variant="secondary" onClick={startCamera}>Aktifkan Kamera</Button>
                                </div>
                            ) : (
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    className="w-full h-full object-cover mirror-mode scale-x-[-1]"
                                />
                            )}
                            <canvas ref={canvasRef} className="hidden" />
                        </div>

                        {/* Location Indicator */}
                        <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900 text-sm">
                            <MapPin className={`w-5 h-5 ${location ? "text-green-500" : "text-amber-500"}`} />
                            <div className="flex-1">
                                <p className="font-medium">{location ? "Lokasi Diamankan" : "Menunggu Lokasi"}</p>
                                {locationError && <p className="text-xs text-red-500">{locationError}</p>}
                            </div>
                            {!location && (
                                <Button size="sm" variant="outline" onClick={captureLocation}>Lacak Saya</Button>
                            )}
                        </div>

                    </CardContent>
                )}

                <CardFooter className="bg-slate-50 dark:bg-slate-900 py-4 border-t rounded-b-lg">
                    {!isCheckedIn ? (
                        <Button
                            className="w-full text-lg py-6"
                            size="lg"
                            disabled={!stream || !location || processing}
                            onClick={() => handleAttendance("in")}
                        >
                            {processing ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <LogIn className="w-5 h-5 mr-2" />}
                            Absen Masuk Sekarang
                        </Button>
                    ) : !isCheckedOut ? (
                        <Button
                            variant="destructive"
                            className="w-full text-lg py-6"
                            size="lg"
                            disabled={!stream || !location || processing}
                            onClick={() => handleAttendance("out")}
                        >
                            {processing ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <LogOut className="w-5 h-5 mr-2" />}
                            Akhiri Shift
                        </Button>
                    ) : (
                        <div className="w-full text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
                            Kehadiran Anda telah terverifikasi selama {todayAttendance.work_hours} jam untuk hari ini.
                        </div>
                    )}
                </CardFooter>
            </Card>
        </div>
    )
}
