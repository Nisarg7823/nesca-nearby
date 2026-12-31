import { expect, it } from "vitest";
import { distanceKm, withinRadius } from "@/lib/distance";

const ahmedabad = { lat: 23.0225, lng: 72.5714 };
const hyderabad = { lat: 17.385, lng: 78.4867 };

it("measures a known distance", () => {
  expect(distanceKm(ahmedabad, hyderabad)).toBeGreaterThan(860);
  expect(distanceKm(ahmedabad, hyderabad)).toBeLessThan(890);
  expect(distanceKm(ahmedabad, ahmedabad)).toBe(0);
});

it("drops places outside the radius and sorts nearest first", () => {
  const near = { lat: 23.03, lng: 72.5714 };
  const nearer = { lat: 23.024, lng: 72.5714 };
  const result = withinRadius([near, hyderabad, nearer], ahmedabad, 5);
  expect(result.map((p) => p.lat)).toEqual([nearer.lat, near.lat]);
});
