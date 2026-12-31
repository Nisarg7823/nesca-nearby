import { AppError, errorResponse } from "@/lib/errors";
import { parseQuery } from "@/lib/query";
import { search } from "@/lib/search";
import { checkRateLimit } from "@/lib/rateLimit";
import { readBody, readCoordinates, readRadius, readText } from "@/lib/validate";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    checkRateLimit(request);
    const body = await readBody(request);
    const { text, openNow } = parseQuery(readText(body.query, "what you are looking for"));
    if (!text) throw new AppError("invalid_input", "Say what you are looking for, such as “pharmacies”.");
    const result = await search({ ...readCoordinates(body), radiusKm: readRadius(body.radiusKm), text, openNow });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
