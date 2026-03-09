"use client"

import { useEffect, useState } from "react"
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import { MapPin } from "lucide-react"

// Fix for default marker icon in leaflet with nextjs
import L from "leaflet"
// We don't need the default icon if we use a custom fixed UI marker, but good to have if we use Markers
// delete (L.Icon.Default.prototype as any)._getIconUrl
// L.Icon.Default.mergeOptions({
//     iconRetinaUrl: '/leaflet/marker-icon-2x.png',
//     iconUrl: '/leaflet/marker-icon.png',
//     shadowUrl: '/leaflet/marker-shadow.png',
// })

interface MapPickerProps {
    center: { lat: number; lng: number }
    zoom?: number
    onLocationSelect: (lat: number, lng: number) => void
}

function MapUpdater({ center }: { center: { lat: number; lng: number } }) {
    const map = useMap()

    useEffect(() => {
        map.flyTo([center.lat, center.lng], map.getZoom())
    }, [center, map])

    return null
}

function MapEventHandler({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
    const map = useMapEvents({
        moveend: () => {
            const center = map.getCenter()
            onLocationSelect(center.lat, center.lng)
        },
    })
    return null
}

export default function MapPicker({ center, zoom = 13, onLocationSelect }: MapPickerProps) {
    // We use a key to force re-render if needed, but flyTo in MapUpdater handles updates better

    return (
        <div className="relative z-0 h-[300px] w-full rounded-md overflow-hidden border">
            <MapContainer
                center={[center.lat, center.lng]}
                zoom={zoom}
                style={{ height: "100%", width: "100%" }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapUpdater center={center} />
                <MapEventHandler onLocationSelect={onLocationSelect} />
            </MapContainer>

            {/* Center Marker Overlay */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[1000] pointer-events-none text-primary pb-8">
                <MapPin className="h-8 w-8 fill-current" />
            </div>
        </div>
    )
}
