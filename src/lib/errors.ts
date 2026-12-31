import type { ApiError, ErrorCode } from "./types";

const STATUS: Record<ErrorCode, number> = {
  invalid_input: 400,
  location_not_found: 404,
  not_understood: 422,
  rate_limited: 429,
  provider_down: 503,
};

/** An error whose message is safe to show to the user. */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly suggestions?: string[],
  ) {
    super(message);
  }
}

export function errorResponse(error: unknown): Response {
  const known =
    error instanceof AppError
      ? error
      : new AppError("provider_down", "Something went wrong on our side. Try again.");
  if (known !== error) console.error("Unexpected error:", error instanceof Error ? error.message : "unknown");
  const body: ApiError = {
    error: { code: known.code, message: known.message, suggestions: known.suggestions },
  };
  return Response.json(body, { status: STATUS[known.code] });
}
