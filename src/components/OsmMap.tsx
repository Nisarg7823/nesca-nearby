"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { LatLng, Place } from "@/lib/types";

const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Shows OpenStreetMap results only. Google results must be shown on a Google map. */
export default function OsmMap({ places, centre, showCentre }: { places: Place[]; centre: LatLng; showCentre: boolean }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    const map = L.map(container.current, { scrollWheelZoom: false });
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map);
    // A centre found by Google may not be drawn on this map.
    if (showCentre) {
      L.circleMarker(centre, { radius: 6, color: "#ffffff", weight: 2, fillColor: "#17211c", fillOpacity: 1 })
        .bindTooltip("Search centre")
        .addTo(map);
    }
    places.forEach((place, index) => {
      // textContent, not HTML: names come from public data.
      const label = document.createElement("span");
      label.textContent = `${index + 1}. ${place.name}`;
      L.circleMarker(place, { radius: 8, color: "#ffffff", weight: 2, fillColor: "#0b6b4b", fillOpacity: 1 })
        .bindPopup(label)
        .addTo(map);
    });
    map.fitBounds(L.latLngBounds(showCentre ? [centre, ...places] : places), { padding: [28, 28], maxZoom: 16 });
    return () => {
      map.remove();
    };
  }, [places, centre, showCentre]);

  return <div ref={container} role="region" aria-label="Map of results" className="isolate h-full w-full rounded-md border border-line" />;
}
