import { words } from "../categories";
import { fetchJson, userAgent } from "../http";
import type { LatLng } from "../types";
import type { OsmPlace, OsmTarget } from "./osm";

const BASE = "https://photon.komoot.io";
const LIMIT = "50";
const BUSINESS_KEYS = new Set(["amenity", "shop", "office", "craft", "healthcare", "leisure", "tourism"]);
const OSM_TYPES: Record<string, string> = { N: "node", W: "way", R: "relation" };

type PhotonFeature = {
  geometry: { coordinates: [lng: number, lat: number] };
  properties: Record<string, string | number | undefined> & { osm_type: string; osm_id: number };
};
export type PhotonResponse = { features: PhotonFeature[] };

export function normalisePhoton(response: PhotonResponse, target: OsmTarget): OsmPlace[] {
  return response.features.flatMap(({ geometry, properties: p }) => {
    // Photon's text search is fuzzy, so keep only businesses whose name has every word asked for.
    if (target.kind === "name") {
      const name = words(String(p.name ?? ""));
      if (!BUSINESS_KEYS.has(String(p.osm_key)) || !words(target.name).every((word) => name.includes(word))) return [];
    }
    const category = target.kind === "category" ? target.category.label : String(p.osm_value).replaceAll("_", " ");
    const street = [p.housenumber, p.street].filter(Boolean).join(" ");
    const [lng, lat] = geometry.coordinates;
    return [
      {
        id: `${OSM_TYPES[p.osm_type]}/${p.osm_id}`,
        name: String(p.name ?? `Unnamed (${category.toLowerCase()})`),
        category,
        address: [street, p.district, p.city, p.postcode].filter(Boolean).join(", ") || null,
        hours: null,
        lat,
        lng,
      },
    ];
  });
}

export async function searchPhoton(target: OsmTarget, centre: LatLng, radiusM: number): Promise<OsmPlace[]> {
  const params = new URLSearchParams({ lat: String(centre.lat), lon: String(centre.lng), limit: LIMIT, lang: "en" });
  let path = "/api/";
  if (target.kind === "category") {
    path = "/reverse";
    params.set("radius", String(radiusM / 1000));
    for (const [key, value] of target.category.tags) params.append("osm_tag", `${key}:${value}`);
  } else {
    const dLat = radiusM / 111_000;
    const dLng = dLat / Math.max(0.01, Math.cos((centre.lat * Math.PI) / 180));
    params.set("q", target.name);
    params.set("bbox", [centre.lng - dLng, centre.lat - dLat, centre.lng + dLng, centre.lat + dLat].join(","));
  }
  const response = await fetchJson<PhotonResponse>("Photon", `${BASE}${path}?${params}`, {
    headers: { "User-Agent": userAgent() },
  });
  return normalisePhoton(response, target);
}
