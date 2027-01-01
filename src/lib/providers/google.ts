import { withinRadius } from "../distance";
import { fetchJson } from "../http";
import { GOOGLE_PAGE_SIZE } from "../limits";
import type { GeocodeResponse, LatLng, Place, Provider, ProviderResult, SearchRequest } from "../types";

const SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";
const GEOCODE_URL = "https://geocode.googleapis.com/v4/geocode/address/";

/**
 * Every field here is billed as Text Search Pro. Opening hours, phone, rating and
 * website would move each call to the Enterprise tier, so they are left out.
 */
const FIELDS = ["id", "displayName", "formattedAddress", "location", "primaryTypeDisplayName", "businessStatus", "googleMapsUri"];

type GoogleLocation = { latitude: number; longitude: number };
type GooglePlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: GoogleLocation;
  primaryTypeDisplayName?: { text: string };
  businessStatus?: string;
  googleMapsUri?: string;
};
export type GoogleSearchResponse = { places?: GooglePlace[] };
type GoogleGeocodeResponse = { results?: { location?: GoogleLocation; formattedAddress?: string }[] };

const apiKey = () => process.env.GOOGLE_MAPS_SERVER_KEY?.trim();
export const isGoogleConfigured = () => Boolean(apiKey());

export function normaliseGoogle(response: GoogleSearchResponse, centre: LatLng, radiusKm: number, openNow: boolean): Place[] {
  const places = (response.places ?? []).flatMap((place) => {
    if (!place.location || !place.displayName || (place.businessStatus && place.businessStatus !== "OPERATIONAL")) return [];
    return [
      {
        id: place.id,
        name: place.displayName.text,
        category: place.primaryTypeDisplayName?.text ?? "Business",
        address: place.formattedAddress ?? null,
        openNow,
        hours: null,
        url: place.googleMapsUri ?? `https://www.google.com/maps/place/?q=place_id:${place.id}`,
        lat: place.location.latitude,
        lng: place.location.longitude,
      },
    ];
  });
  // The location sent to Google is a preference, not a limit, so the radius is enforced here.
  return withinRadius(places, centre, radiusKm);
}

export const googleProvider: Provider = {
  id: "google",
  isConfigured: isGoogleConfigured,

  async search({ text, openNow, radiusKm, lat, lng }: SearchRequest): Promise<ProviderResult> {
    const response = await fetchJson<GoogleSearchResponse>("Google Places", SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey() ?? "",
        "X-Goog-FieldMask": FIELDS.map((field) => `places.${field}`).join(","),
      },
      body: JSON.stringify({
        textQuery: text,
        pageSize: GOOGLE_PAGE_SIZE,
        languageCode: "en",
        ...(openNow && { openNow: true }),
        locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: radiusKm * 1000 } },
      }),
    });
    return {
      places: normaliseGoogle(response, { lat, lng }, radiusKm, openNow),
      service: "Google Maps",
      fetchedAt: new Date().toISOString(),
      openNowApplied: openNow,
      interpretation: null,
    };
  },
};

export async function geocodeWithGoogle(text: string): Promise<GeocodeResponse | null> {
  const response = await fetchJson<GoogleGeocodeResponse>("Google Geocoding", `${GEOCODE_URL}${encodeURIComponent(text)}?languageCode=en`, {
    headers: { "X-Goog-Api-Key": apiKey() ?? "", "X-Goog-FieldMask": "results.location,results.formattedAddress" },
  });
  const first = response.results?.[0];
  if (!first?.location) return null;
  return { lat: first.location.latitude, lng: first.location.longitude, label: first.formattedAddress ?? text, source: "google" };
}
