import { AppError } from "./errors";
import { googleProvider } from "./providers/google";
import { osmProvider } from "./providers/osm";
import type { Provider, SearchRequest, SearchResponse } from "./types";

/** In order of preference. Each one is tried only if those before it could not answer. */
const PROVIDERS: Provider[] = [googleProvider, osmProvider];

export async function search(request: SearchRequest, providers = PROVIDERS): Promise<SearchResponse> {
  let fallbackReason: string | null = null;
  let lastError: unknown;

  for (const provider of providers) {
    if (!provider.isConfigured()) {
      fallbackReason ??= "Google Places is not set up on this deployment.";
      continue;
    }
    try {
      const result = await provider.search(request);
      return { ...result, source: provider.id, openNowRequested: request.openNow, fallbackReason };
    } catch (error) {
      lastError = error;
      fallbackReason = error instanceof AppError ? error.message : "The main source failed.";
      console.warn(`Provider ${provider.id} failed:`, error instanceof Error ? error.message : "unknown");
    }
  }
  throw lastError ?? new AppError("provider_down", "No data source is available.");
}
