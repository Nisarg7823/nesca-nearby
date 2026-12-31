import { expect, it } from "vitest";
import { readBody, readCoordinates, readRadius, readText } from "@/lib/validate";

const post = (body: string) => new Request("https://x.test", { method: "POST", body });

it("rejects bodies that are too long or not an object", async () => {
  await expect(readBody(post("x".repeat(2001)))).rejects.toThrow(/too long/);
  await expect(readBody(post("{"))).rejects.toThrow(/valid JSON/);
  await expect(readBody(post("null"))).rejects.toThrow(/valid JSON/);
});

it("checks text, coordinates and radius", () => {
  expect(readText("  a   b ", "x")).toBe("a b");
  expect(() => readText("", "a location")).toThrow("Enter a location.");
  expect(() => readText("a".repeat(121), "x")).toThrow(/under 120/);
  expect(() => readCoordinates({ lat: 91, lng: 0 })).toThrow();
  expect(() => readCoordinates({ lat: "1", lng: 0 })).toThrow();
  expect(() => readRadius(50)).toThrow();
});
