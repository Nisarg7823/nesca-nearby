import { unstable_cache } from "next/cache";
import { AppError } from "./errors";
import { fetchJson, userAgent } from "./http";
import type { GeocodeResponse } from "./types";

type NominatimResult = { lat: string; lon: string; display_name: string };

let nextSlot = 0;

/** Spaces calls 1.1 s apart. Best effort: each serverless instance keeps its own clock. */
async function waitForNominatimSlot() {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  if (slot - now > 5000) throw new AppError("rate_limited", "Too many location lookups right now. Try again in a few seconds.");
  nextSlot = slot + 1100;
  if (slot > now) await new Promise((resolve) => setTimeout(resolve, slot - now));
}

const askNominatim = unstable_cache(
  async (text: string): Promise<GeocodeResponse | null> => {
    await waitForNominatimSlot();
    const params = new URLSearchParams({ q: text, format: "jsonv2", limit: "1", "accept-language": "en" });
    const [first] = await fetchJson<NominatimResult[]>(
      "The OpenStreetMap location search",
      `https://nominatim.openstreetmap.org/search?${params}`,
      { headers: { "User-Agent": userAgent() } },
    );
    if (!first) return null;
    return { lat: Number(first.lat), lng: Number(first.lon), label: first.display_name, source: "osm" };
  },
  ["nominatim-v1"],
  { revalidate: 60 * 60 * 24 * 30 },
);

export async function geocode(text: string): Promise<GeocodeResponse> {
  const found = await askNominatim(text.toLowerCase());
  if (!found) {
    throw new AppError("location_not_found", `We could not find a place called “${text}”. Check the spelling or add a city or country.`);
  }
  return found;
}
