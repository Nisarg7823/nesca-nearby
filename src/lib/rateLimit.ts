import { AppError } from "./errors";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;
const MAX_TRACKED = 5000;

const recent = new Map<string, number[]>();

/**
 * Allows 30 requests a minute per IP address. Best effort: each serverless instance
 * counts separately, so this slows down casual abuse but is not a hard limit.
 */
export function checkRateLimit(request: Request, now = Date.now()) {
  // Vercel sets this header itself, so visitors cannot forge it there.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const times = (recent.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (times.length >= MAX_REQUESTS) {
    throw new AppError("rate_limited", "You have searched a lot in the last minute. Wait a moment and try again.");
  }
  times.push(now);
  if (recent.size >= MAX_TRACKED) recent.clear();
  recent.set(ip, times);
}
