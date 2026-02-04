"use client"

import { useEffect, useState } from "react"
import Image from "next/image"

const images = [
    "/backgrounds/market_vegetable.png",
    "/backgrounds/market_meat.png",
    "/backgrounds/market_fish.png",
    "/backgrounds/market_staple.png",
    "/backgrounds/market_spices.png",
]

export function BackgroundSlider() {
    const [currentIndex, setCurrentIndex] = useState(0)

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % images.length)
        }, 5000)

        return () => clearInterval(interval)
    }, [])

    return (
        <div className="absolute inset-0 z-0 overflow-hidden">
            <div className="absolute inset-0 bg-white/50 z-10" /> {/* Overlay for readability */}
            {images.map((src, index) => (
                <div
                    key={src}
                    className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentIndex ? "opacity-100" : "opacity-0"
                        }`}
                >
                    <Image
                        src={src || "/placeholder.svg"}
                        alt={`Market background ${index + 1}`}
                        fill
                        className="object-cover"
                        priority={index === 0}
                    />
                </div>
            ))}
        </div>
    )
}
