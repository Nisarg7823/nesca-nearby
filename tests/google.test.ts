import { afterEach, describe, expect, it, vi } from "vitest";
import { googleProvider, normaliseGoogle } from "@/lib/providers/google";

const centre = { lat: 23.0225, lng: 72.5714 };
const place = (id: string, latitude: number, extra = {}) => ({
  id, displayName: { text: `Place ${id}` }, formattedAddress: "Main Rd", location: { latitude, longitude: 72.5714 }, googleMapsUri: `https://maps.google.com/?cid=${id}`, ...extra,
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("normaliseGoogle", () => {
  it("enforces the radius, sorts by distance and drops closed businesses", () => {
    const response = { places: [place("far", 24), place("b", 23.03), place("a", 23.023), place("shut", 23.0225, { businessStatus: "CLOSED_PERMANENTLY" })] };
    expect(normaliseGoogle(response, centre, 5, false).map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("handles an empty answer", () => {
    expect(normaliseGoogle({}, centre, 5, false)).toEqual([]);
  });
});

describe("googleProvider", () => {
  it("is off without a key", () => {
    vi.stubEnv("GOOGLE_MAPS_SERVER_KEY", "");
    expect(googleProvider.isConfigured()).toBe(false);
  });

  it("asks only for Pro-tier fields and passes the open-now filter", async () => {
    vi.stubEnv("GOOGLE_MAPS_SERVER_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ places: [place("a", 23.023)] }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await googleProvider.search({ ...centre, text: "coffee", openNow: true, radiusKm: 3 });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers["X-Goog-FieldMask"]).not.toMatch(/hours|rating|phone|website|review/i);
    expect(init.cache).toBe("no-store");
    expect(JSON.parse(init.body)).toMatchObject({ textQuery: "coffee", openNow: true, locationBias: { circle: { radius: 3000 } } });
    expect(result.places[0].openNow).toBe(true);
  });
});
