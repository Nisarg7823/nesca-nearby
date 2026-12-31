import { AppError } from "./errors";

export const RADII_KM = [1, 3, 5, 10];
export const DEFAULT_RADIUS_KM = 5;
export const MAX_TEXT = 120;

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > 2000) throw new AppError("invalid_input", "That request is too long.");
  try {
    const body: unknown = JSON.parse(raw);
    if (body && typeof body === "object") return body as Record<string, unknown>;
  } catch {}
  throw new AppError("invalid_input", "The request was not valid JSON.");
}

export function readText(value: unknown, what: string): string {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (!text) throw new AppError("invalid_input", `Enter ${what}.`);
  if (text.length > MAX_TEXT) throw new AppError("invalid_input", `Keep ${what} under ${MAX_TEXT} characters.`);
  return text;
}

export function readCoordinates(body: Record<string, unknown>) {
  const { lat, lng } = body;
  const valid = (value: unknown, limit: number): value is number =>
    typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
  if (!valid(lat, 90) || !valid(lng, 180)) throw new AppError("invalid_input", "Choose a location first.");
  return { lat, lng };
}

export function readRadius(value: unknown): number {
  if (typeof value === "number" && RADII_KM.includes(value)) return value;
  throw new AppError("invalid_input", `Radius must be one of ${RADII_KM.join(", ")} km.`);
}
