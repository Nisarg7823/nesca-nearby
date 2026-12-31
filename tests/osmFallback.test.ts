import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
const { osmProvider } = await import("@/lib/providers/osm");

const request = { lat: 23, lng: 72, text: "pharmacy", openNow: false, radiusKm: 5 };
const overpassAnswer = { elements: [{ type: "node", id: 1, lat: 23, lon: 72, tags: { name: "From Overpass" } }] };
const photonAnswer = { features: [{ geometry: { coordinates: [72, 23] }, properties: { osm_type: "N", osm_id: 2, name: "From Photon" } }] };

const stub = (overpass: () => Promise<Response>, photon: () => Promise<Response>) =>
  vi.stubGlobal("fetch", (url: string) => (url.includes("overpass") ? overpass() : photon()));
const names = async () => {
  const pending = osmProvider.search(request).then((r) => r.places.map((p) => p.name));
  pending.catch(() => {});
  await vi.advanceTimersByTimeAsync(10_000);
  return pending;
};
const later = (body: unknown, ms: number) => new Promise<Response>((resolve) => setTimeout(() => resolve(Response.json(body)), ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("uses Overpass when it is quick", async () => {
  stub(() => later(overpassAnswer, 1000), () => later(photonAnswer, 10));
  expect(await names()).toEqual(["From Overpass"]);
});

it("uses Photon when Overpass is busy or hangs", async () => {
  stub(async () => new Response("", { status: 504 }), () => later(photonAnswer, 10));
  expect(await names()).toEqual(["From Photon"]);
  stub(() => later(overpassAnswer, 7000), () => later(photonAnswer, 10));
  expect(await names()).toEqual(["From Photon"]);
});

it("treats an error inside a 200 answer as a failure", async () => {
  stub(() => later({ elements: [], remark: "runtime error: timed out" }, 10), () => later(photonAnswer, 10));
  expect(await names()).toEqual(["From Photon"]);
});

it("waits for a slow Overpass if Photon fails, and reports it when both fail", async () => {
  stub(() => later(overpassAnswer, 7000), async () => new Response("", { status: 429 }));
  expect(await names()).toEqual(["From Overpass"]);
  stub(async () => new Response("", { status: 504 }), async () => new Response("", { status: 429 }));
  await expect(names()).rejects.toMatchObject({ code: "provider_down" });
});
