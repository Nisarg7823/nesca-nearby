import { expect, it } from "vitest";
import { checkRateLimit } from "@/lib/rateLimit";

const from = (ip: string) => new Request("https://x.test", { headers: { "x-forwarded-for": ip } });

it("limits one address without affecting another, then recovers", () => {
  for (let i = 0; i < 30; i++) checkRateLimit(from("1.1.1.1"), 1000);
  expect(() => checkRateLimit(from("1.1.1.1"), 1000)).toThrow(/searched a lot/);
  expect(() => checkRateLimit(from("2.2.2.2"), 1000)).not.toThrow();
  expect(() => checkRateLimit(from("1.1.1.1"), 62_000)).not.toThrow();
});
