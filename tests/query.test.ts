import { describe, expect, it } from "vitest";
import { parseQuery } from "@/lib/query";

describe("parseQuery", () => {
  it.each([
    ["pharmacies near me", "pharmacies", false],
    ["coffee open now", "coffee", true],
    ["Coffee open right now near me?", "Coffee", true],
    ["nearest ATM", "ATM", false],
    ["a pharmacy that is open now", "a pharmacy", true],
    ["somewhere to fix my phone screen", "somewhere to fix my phone screen", false],
    ["near me", "", false],
    ["Open Kitchen", "Open Kitchen", false],
  ])("%s", (raw, text, openNow) => {
    expect(parseQuery(raw)).toEqual({ text, openNow });
  });
});
