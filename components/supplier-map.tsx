"use client"

import { useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin } from "lucide-react"

type Location = {
  id: string
  name: string
  lat: number
  lng: number
  type: "branch" | "supplier"
  rating?: number
  distance_km?: string
}

type SupplierMapProps = {
  branchLocation?: { lat: number; lng: number; name: string }
  suppliers?: Array<{
    id: string
    name: string
    lat: number
    lng: number
    rating?: number
    distance_km?: string
  }>
  className?: string
}

export function SupplierMap({ branchLocation, suppliers = [], className }: SupplierMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)

  // Calculate bounds for all locations
  const allLocations: Location[] = [
    ...(branchLocation
      ? [
          {
            id: "branch",
            name: branchLocation.name,
            lat: branchLocation.lat,
            lng: branchLocation.lng,
            type: "branch" as const,
          },
        ]
      : []),
    ...suppliers.map((s) => ({
      id: s.id,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      type: "supplier" as const,
      rating: s.rating,
      distance_km: s.distance_km,
    })),
  ]

  // Simple SVG-based map visualization
  const getViewBox = () => {
    if (allLocations.length === 0) return { minLat: -6.2, maxLat: -6.1, minLng: 106.8, maxLng: 106.9 }

    const lats = allLocations.map((l) => l.lat)
    const lngs = allLocations.map((l) => l.lng)
    const padding = 0.02

    return {
      minLat: Math.min(...lats) - padding,
      maxLat: Math.max(...lats) + padding,
      minLng: Math.min(...lngs) - padding,
      maxLng: Math.max(...lngs) + padding,
    }
  }

  const viewBox = getViewBox()
  const width = 400
  const height = 300

  const latToY = (lat: number) => {
    return height - ((lat - viewBox.minLat) / (viewBox.maxLat - viewBox.minLat)) * height
  }

  const lngToX = (lng: number) => {
    return ((lng - viewBox.minLng) / (viewBox.maxLng - viewBox.minLng)) * width
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          Location Map
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div ref={mapRef} className="relative bg-muted/30 rounded-lg overflow-hidden">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-64">
            {/* Grid lines */}
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.5"
                  className="text-muted-foreground/20"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />

            {/* Draw lines from branch to suppliers */}
            {branchLocation &&
              suppliers.map((supplier) => (
                <line
                  key={`line-${supplier.id}`}
                  x1={lngToX(branchLocation.lng)}
                  y1={latToY(branchLocation.lat)}
                  x2={lngToX(supplier.lng)}
                  y2={latToY(supplier.lat)}
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                  className="text-muted-foreground/40"
                />
              ))}

            {/* Supplier markers */}
            {suppliers.map((supplier, index) => (
              <g
                key={supplier.id}
                transform={`translate(${lngToX(supplier.lng)}, ${latToY(supplier.lat)})`}
                className="cursor-pointer"
                onClick={() =>
                  setSelectedLocation({
                    id: supplier.id,
                    name: supplier.name,
                    lat: supplier.lat,
                    lng: supplier.lng,
                    type: "supplier",
                    rating: supplier.rating,
                    distance_km: supplier.distance_km,
                  })
                }
              >
                <circle r="16" className="fill-primary/20" />
                <circle r="8" className="fill-primary" />
                <text y="-20" textAnchor="middle" className="fill-foreground text-xs font-medium">
                  {index + 1}
                </text>
              </g>
            ))}

            {/* Branch marker */}
            {branchLocation && (
              <g
                transform={`translate(${lngToX(branchLocation.lng)}, ${latToY(branchLocation.lat)})`}
                className="cursor-pointer"
                onClick={() =>
                  setSelectedLocation({
                    id: "branch",
                    name: branchLocation.name,
                    lat: branchLocation.lat,
                    lng: branchLocation.lng,
                    type: "branch",
                  })
                }
              >
                <circle r="20" className="fill-emerald-500/20" />
                <circle r="10" className="fill-emerald-500" />
                <text y="4" textAnchor="middle" className="fill-white text-xs font-bold">
                  B
                </text>
              </g>
            )}
          </svg>

          {/* Legend */}
          <div className="absolute bottom-2 left-2 flex gap-2">
            <Badge variant="outline" className="text-xs gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Branch
            </Badge>
            <Badge variant="outline" className="text-xs gap-1">
              <span className="w-2 h-2 rounded-full bg-primary" />
              Suppliers
            </Badge>
          </div>

          {/* Selected Location Info */}
          {selectedLocation && (
            <div className="absolute top-2 right-2 bg-background/95 backdrop-blur-sm border rounded-lg p-3 max-w-[180px]">
              <p className="font-medium text-sm">{selectedLocation.name}</p>
              <p className="text-xs text-muted-foreground">
                {selectedLocation.type === "branch" ? "Your Branch" : "Supplier"}
              </p>
              {selectedLocation.type === "supplier" && (
                <div className="mt-1 text-xs">
                  {selectedLocation.distance_km && <p>{selectedLocation.distance_km} km away</p>}
                  {selectedLocation.rating && <p>Rating: {selectedLocation.rating.toFixed(1)}/5</p>}
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
