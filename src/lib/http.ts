import { AppError } from "./errors";

const TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 600;

/** The identifying User-Agent that OpenStreetMap services ask for. */
export function userAgent(): string {
  const contact = process.env.CONTACT_EMAIL;
  return `nesca-nearby/0.1${contact ? ` (${contact})` : ""}`;
}

/**
 * Fetches JSON with an 8 second limit per call. Retries once, on 5xx only.
 * A 429 is never retried: the caller should move to another provider.
 */
export async function fetchJson<T>(service: string, url: string, init: RequestInit = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return (await response.json()) as T;
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      throw new AppError("provider_down", `${service} ${timedOut ? "took too long to answer" : "could not be reached"}.`);
    }

    if (response.status === 429) {
      throw new AppError("rate_limited", `${service} has hit its usage limit.`);
    }
    if (response.status >= 500 && attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      continue;
    }
    throw new AppError("provider_down", `${service} refused the request (HTTP ${response.status}).`);
  }
}
