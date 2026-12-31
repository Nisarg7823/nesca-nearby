import { AppError } from "../errors";
import { fetchJson, userAgent } from "../http";
import type { LatLng } from "../types";
import type { OsmPlace, OsmTarget } from "./osm";

const ENDPOINT = "https://overpass.private.coffee/api/interpreter";
const BUSINESS_KEYS = "^(amenity|shop|office|craft|healthcare|leisure|tourism)$";

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};
export type OverpassResponse = { elements: OverpassElement[]; remark?: string };

/**
 * Makes user text safe inside an Overpass regular expression. Only letters, digits
 * and spaces survive; anything else becomes ".", which matches any one character.
 * Quotes and backslashes therefore cannot reach the query.
 */
export function escapeForRegex(text: string): string {
  return text.trim().replace(/[^\p{L}\p{M}\p{N} ]/gu, ".");
}

export function buildQuery(target: OsmTarget, centre: LatLng, radiusM: number): string {
  const around = `(around:${Math.round(radiusM)},${centre.lat},${centre.lng})`;
  const filters =
    target.kind === "category"
      ? target.category.tags.map(([key, value]) => `nwr["${key}"="${value}"]${around};`)
      : [`nwr["name"~"${escapeForRegex(target.name)}",i][~"${BUSINESS_KEYS}"~"."]${around};`];
  return `[out:json][timeout:7];(${filters.join("")});out center tags 3000;`;
}

export function normaliseOverpass(response: OverpassResponse, target: OsmTarget): OsmPlace[] {
  return response.elements.flatMap((element) => {
    const lat = element.lat ?? element.center?.lat;
    const lng = element.lon ?? element.center?.lon;
    if (lat === undefined || lng === undefined) return [];

    const tags = element.tags ?? {};
    const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
    const address = [street, tags["addr:suburb"], tags["addr:city"], tags["addr:postcode"]].filter(Boolean).join(", ");
    const kind = tags.amenity ?? tags.shop ?? tags.craft ?? tags.healthcare ?? tags.leisure ?? tags.tourism ?? tags.office;
    const category = target.kind === "category" ? target.category.label : (kind ?? "place").replaceAll("_", " ");

    return [
      {
        id: `${element.type}/${element.id}`,
        name: tags["name:en"] ?? tags.name ?? tags.brand ?? tags.operator ?? `Unnamed (${category.toLowerCase()})`,
        category,
        address: address || null,
        hours: tags.opening_hours ?? null,
        lat,
        lng,
      },
    ];
  });
}

export async function searchOverpass(target: OsmTarget, centre: LatLng, radiusM: number): Promise<OsmPlace[]> {
  const response = await fetchJson<OverpassResponse>("Overpass", ENDPOINT, {
    method: "POST",
    headers: { "User-Agent": userAgent() },
    body: new URLSearchParams({ data: buildQuery(target, centre, radiusM) }),
  });
  // Overpass can report a failed query inside a 200 response.
  if (response.remark?.includes("error")) {
    throw new AppError("provider_down", "Overpass could not finish the query.");
  }
  return normaliseOverpass(response, target);
}
