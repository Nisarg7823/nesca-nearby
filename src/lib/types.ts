export type LatLng = { lat: number; lng: number };

export type SourceId = "google" | "osm";

export type Place = LatLng & {
  id: string;
  name: string;
  category: string;
  address: string | null;
  distanceKm: number;
  /** Set only when the source confirmed it. Never guessed. */
  openNow: boolean;
  /** Raw opening hours as mapped, when the source lists them. */
  hours: string | null;
  url: string;
};

export type SearchRequest = LatLng & {
  text: string;
  openNow: boolean;
  radiusKm: number;
};

export type ProviderResult = {
  places: Place[];
  /** Human-readable name of the service that answered. */
  service: string;
  /** When the source was actually asked, which can be earlier than now if cached. */
  fetchedAt: string;
  openNowApplied: boolean;
  /** What the provider understood, when it had to interpret the request. */
  interpretation: string | null;
};

export interface Provider {
  id: SourceId;
  isConfigured(): boolean;
  search(request: SearchRequest): Promise<ProviderResult>;
}

export type SearchResponse = ProviderResult & {
  openNowRequested: boolean;
  source: SourceId;
  /** Why a preferred source did not answer, or null if it did. */
  fallbackReason: string | null;
};

export type GeocodeResponse = LatLng & { label: string; source: SourceId };

export type ErrorCode =
  | "invalid_input"
  | "location_not_found"
  | "not_understood"
  | "rate_limited"
  | "provider_down";

export type ApiError = { error: { code: ErrorCode; message: string; suggestions?: string[] } };
