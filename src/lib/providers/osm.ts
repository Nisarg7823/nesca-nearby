import { unstable_cache } from "next/cache";
import { type Category, matchCategory, SUGGESTIONS } from "../categories";
import { withinRadius } from "../distance";
import { AppError } from "../errors";
import { MAX_RESULTS } from "../limits";
import type { LatLng, Place, Provider, ProviderResult, SearchRequest } from "../types";
import { searchOverpass } from "./overpass";
import { searchPhoton } from "./photon";

export type OsmPlace = Omit<Place, "distanceKm" | "openNow" | "url">;
export type OsmTarget = { kind: "category"; category: Category } | { kind: "name"; name: string };
type OsmAnswer = { places: OsmPlace[]; service: string; fetchedAt: string };

const CACHE_SECONDS = 60 * 60 * 6;
/** Rounding the centre moves it by up to ~80 m, so ask for slightly more and filter exactly later. */
const ROUNDING_MARGIN_M = 100;

const round = (value: number) => Math.round(value * 1000) / 1000;

/** How long Overpass, which has richer data, may take before Photon is asked as well. */
const OVERPASS_HEAD_START_MS = 3000;

async function askOsm(target: OsmTarget, centre: LatLng, radiusKm: number): Promise<OsmAnswer> {
  const radiusM = radiusKm * 1000 + ROUNDING_MARGIN_M;
  const answer = (places: OsmPlace[], service: string): OsmAnswer => ({
    // Trimmed so that a dense city does not exceed the cache's entry size limit.
    places: withinRadius(places, centre, radiusM / 1000).slice(0, 200),
    service,
    fetchedAt: new Date().toISOString(),
  });
  const overpass = searchOverpass(target, centre, radiusM).then((places) => answer(places, "OpenStreetMap via Overpass"));
  const quick = await Promise.race([
    overpass.catch((error: unknown) => {
      console.warn("Overpass failed:", error instanceof Error ? error.message : "unknown");
      return null;
    }),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), OVERPASS_HEAD_START_MS)),
  ]);
  if (quick) return quick;

  try {
    return answer(await searchPhoton(target, centre, radiusM), "OpenStreetMap via Photon");
  } catch (error) {
    console.warn("Photon failed:", error instanceof Error ? error.message : "unknown");
    return overpass; // It may still answer. If it failed too, this reports why.
  }
}

// Failures throw, and thrown errors are never cached.
const askOsmCached = unstable_cache(askOsm, ["osm-search-v1"], { revalidate: CACHE_SECONDS });

export const osmProvider: Provider = {
  id: "osm",
  isConfigured: () => true,

  async search(request: SearchRequest): Promise<ProviderResult> {
    const match = matchCategory(request.text);
    const target: OsmTarget = match
      ? { kind: "category", category: match.category }
      : { kind: "name", name: request.text };
    const centre = { lat: round(request.lat), lng: round(request.lng) };
    const answer = await askOsmCached(target, centre, request.radiusKm);

    const places = withinRadius(answer.places, request, request.radiusKm)
      .slice(0, MAX_RESULTS)
      .map((place) => ({ ...place, openNow: false, url: `https://www.openstreetmap.org/${place.id}` }));

    if (!match && places.length === 0) {
      throw new AppError(
        "not_understood",
        `OpenStreetMap has no category or business name matching “${request.text}” here. Try one of these:`,
        SUGGESTIONS,
      );
    }

    return {
      places,
      service: answer.service,
      fetchedAt: answer.fetchedAt,
      openNowApplied: false,
      interpretation: match
        ? `Matched to the category “${match.category.label}”.${match.ignored.length ? ` Not used: ${match.ignored.join(", ")}.` : ""}`
        : `Matched by business name “${request.text}”.`,
    };
  },
};
