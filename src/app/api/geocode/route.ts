import { errorResponse } from "@/lib/errors";
import { geocode } from "@/lib/geocode";
import { checkRateLimit } from "@/lib/rateLimit";
import { readBody, readText } from "@/lib/validate";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    checkRateLimit(request);
    const body = await readBody(request);
    const place = await geocode(readText(body.text, "a location"));
    return Response.json(place, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
