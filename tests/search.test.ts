import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import { fetchJson } from "@/lib/http";
import { search } from "@/lib/search";
import type { Provider, ProviderResult } from "@/lib/types";

const request = { lat: 1, lng: 1, text: "atm", openNow: false, radiusKm: 5 };
const result: ProviderResult = { places: [], service: "Test", fetchedAt: "", openNowApplied: false, interpretation: null };
const provider = (id: "google" | "osm", run: () => Promise<ProviderResult>, configured = true): Provider => ({ id, isConfigured: () => configured, search: run });
const osm = provider("osm", async () => result);

beforeEach(() => void vi.spyOn(console, "warn").mockImplementation(() => {}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("search", () => {
  it("uses the first provider when it answers", async () => {
    expect(await search(request, [provider("google", async () => result), osm])).toMatchObject({ source: "google", fallbackReason: null });
  });

  it("falls back and says why when Google hits its quota", async () => {
    const google = provider("google", async () => { throw new AppError("rate_limited", "Google Places has hit its usage limit."); });
    expect(await search(request, [google, osm])).toMatchObject({ source: "osm", fallbackReason: "Google Places has hit its usage limit." });
  });

  it("falls back when Google has no key", async () => {
    const answer = await search(request, [provider("google", async () => result, false), osm]);
    expect(answer.source).toBe("osm");
    expect(answer.fallbackReason).toContain("not set up");
  });

  it("reports the last error when everything fails", async () => {
    const down = provider("osm", async () => { throw new AppError("provider_down", "Photon could not be reached."); });
    await expect(search(request, [down])).rejects.toMatchObject({ code: "provider_down" });
  });
});

describe("fetchJson", () => {
  const stub = (...statuses: number[]) => {
    const mock = vi.fn();
    for (const status of statuses) mock.mockResolvedValueOnce(Response.json({ ok: true }, { status }));
    vi.stubGlobal("fetch", mock);
    return mock;
  };

  it("retries once on 5xx", async () => {
    const mock = stub(503, 200);
    expect(await fetchJson("X", "https://x.test")).toEqual({ ok: true });
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it("gives up after the second 5xx", async () => {
    const mock = stub(503, 503);
    await expect(fetchJson("X", "https://x.test")).rejects.toMatchObject({ code: "provider_down" });
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it("does not retry a 429 or a 403", async () => {
    const limited = stub(429);
    await expect(fetchJson("X", "https://x.test")).rejects.toMatchObject({ code: "rate_limited" });
    expect(limited).toHaveBeenCalledTimes(1);
    const refused = stub(403);
    await expect(fetchJson("X", "https://x.test")).rejects.toMatchObject({ code: "provider_down" });
    expect(refused).toHaveBeenCalledTimes(1);
  });
});
