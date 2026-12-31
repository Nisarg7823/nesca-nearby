import { describe, expect, it } from "vitest";
import { matchCategory } from "@/lib/categories";

describe("matchCategory", () => {
  it.each([
    ["pharmacies", "Pharmacy"],
    ["somewhere to fix my phone screen", "Phone shop or repair"],
    ["Cafés", "Café"],
    ["gas station", "Fuel station"],
    ["car park", "Parking"],
    ["parks", "Park"],
    ["fast food", "Fast food"],
    ["bike repair", "Bicycle shop"],
  ])("%s is %s", (text, label) => {
    expect(matchCategory(text)?.category.label).toBe(label);
  });

  it("reports words it could not use", () => {
    expect(matchCategory("cheap vegan coffee")?.ignored).toEqual(["cheap", "vegan"]);
  });

  it("does not guess", () => {
    expect(matchCategory("xyzzy blorp")).toBeNull();
    expect(matchCategory("embarking")).toBeNull();
  });
});
