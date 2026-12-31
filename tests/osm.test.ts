import { describe, expect, it } from "vitest";
import { matchCategory } from "@/lib/categories";
import type { OsmTarget } from "@/lib/providers/osm";
import { buildQuery, escapeForRegex, normaliseOverpass } from "@/lib/providers/overpass";
import { normalisePhoton } from "@/lib/providers/photon";

const pharmacy: OsmTarget = { kind: "category", category: matchCategory("pharmacy")!.category };
const centre = { lat: 23.022, lng: 72.571 };

describe("Overpass", () => {
  it("builds a category query", () => {
    const query = buildQuery(pharmacy, centre, 5100);
    expect(query).toContain('nwr["amenity"="pharmacy"](around:5100,23.022,72.571);');
    expect(query).toContain('nwr["shop"="chemist"]');
  });

  it("cannot be broken out of by user text", () => {
    expect(escapeForRegex('x"](1);out;\\')).toBe("x...1..out..");
    expect(escapeForRegex("McDonald's")).toBe("McDonald.s");
    expect(escapeForRegex("કાફે")).toBe("કાફે");
  });

  it("normalises nodes and ways, and skips elements with no position", () => {
    const places = normaliseOverpass(
      {
        elements: [
          { type: "node", id: 1, lat: 23, lon: 72, tags: { name: "A", opening_hours: "24/7", "addr:street": "Main Rd", "addr:housenumber": "5" } },
          { type: "way", id: 2, center: { lat: 23.1, lon: 72.1 }, tags: {} },
          { type: "relation", id: 3 },
        ],
      },
      pharmacy,
    );
    expect(places).toEqual([
      { id: "node/1", name: "A", category: "Pharmacy", address: "5 Main Rd", hours: "24/7", lat: 23, lng: 72 },
      { id: "way/2", name: "Unnamed (pharmacy)", category: "Pharmacy", address: null, hours: null, lat: 23.1, lng: 72.1 },
    ]);
  });
});

describe("Photon", () => {
  const feature = (name: string, osm_key: string) => ({
    geometry: { coordinates: [72, 23] as [number, number] },
    properties: { osm_type: "N", osm_id: 7, osm_key, osm_value: "cafe", name, street: "Main Rd", city: "Ahmedabad" },
  });

  it("normalises a feature", () => {
    expect(normalisePhoton({ features: [feature("Apollo", "amenity")] }, pharmacy)[0]).toEqual({
      id: "node/7", name: "Apollo", category: "Pharmacy", address: "Main Rd, Ahmedabad", hours: null, lat: 23, lng: 72,
    });
  });

  it("drops fuzzy name matches and things that are not businesses", () => {
    const features = [feature("Starbucks", "amenity"), feature("Star Bank", "amenity"), feature("Starbucks Road", "highway")];
    const places = normalisePhoton({ features }, { kind: "name", name: "starbucks" });
    expect(places.map((p) => p.name)).toEqual(["Starbucks"]);
  });
});
