"use client";

import { useEffect, useRef, useState } from "react";
import type { LatLng, Place } from "@/lib/types";

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

// Only the parts of the Google Maps API used here, to avoid a types package.
type MapInstance = { fitBounds(bounds: unknown, padding: number): void };
type Marker = { map: MapInstance | null };
type GoogleMaps = {
  Map: new (element: HTMLElement, options: object) => MapInstance;
  LatLngBounds: new () => { extend(point: LatLng): void };
  marker: {
    AdvancedMarkerElement: new (options: object) => Marker;
    PinElement: new (options: object) => HTMLElement;
  };
};
declare global {
  interface Window {
    google?: { maps: GoogleMaps };
    onGoogleMapsReady?: () => void;
    gm_authFailure?: () => void;
  }
}

let loading: Promise<GoogleMaps> | null = null;

function loadGoogleMaps(key: string): Promise<GoogleMaps> {
  loading ??= new Promise<GoogleMaps>((resolve, reject) => {
    window.onGoogleMapsReady = () => resolve(window.google!.maps);
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key, v: "weekly", loading: "async", libraries: "marker", callback: "onGoogleMapsReady" })}`;
    script.async = true;
    script.onerror = () => {
      loading = null;
      reject(new Error("Google Maps script did not load"));
    };
    document.head.append(script);
  });
  return loading;
}

/** Google results may only be drawn on a Google map, so there is no other map to fall back to. */
export default function GoogleMap({ places, centre }: { places: Place[]; centre: LatLng }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(!KEY);

  useEffect(() => {
    if (!KEY || !container.current) return;
    const element = container.current;
    let cancelled = false;
    window.gm_authFailure = () => setFailed(true);

    loadGoogleMaps(KEY)
      .then((maps) => {
        if (cancelled) return;
        const map = new maps.Map(element, { center: centre, zoom: 13, mapId: "DEMO_MAP_ID", streetViewControl: false, mapTypeControl: false });
        const bounds = new maps.LatLngBounds();
        bounds.extend(centre);
        const pin = (options: object) => new maps.marker.PinElement({ borderColor: "#ffffff", glyphColor: "#ffffff", ...options });
        new maps.marker.AdvancedMarkerElement({ map, position: centre, title: "Search centre", content: pin({ background: "#17211c", scale: 0.8 }) });
        places.forEach((place, index) => {
          bounds.extend(place);
          new maps.marker.AdvancedMarkerElement({
            map,
            position: { lat: place.lat, lng: place.lng },
            title: `${index + 1}. ${place.name}`,
            content: pin({ background: "#0b6b4b", glyphText: String(index + 1) }),
          });
        });
        map.fitBounds(bounds, 40);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      element.replaceChildren();
    };
  }, [places, centre]);

  if (failed) {
    return (
      <p className="rounded-md border border-line bg-white p-4 text-sm text-muted">
        The Google map is not available here. These results can only be shown on a Google map, so use the links in the list instead.
      </p>
    );
  }
  return <div ref={container} role="region" aria-label="Map of results" className="h-full w-full overflow-hidden rounded-md border border-line" />;
}
