"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiError, GeocodeResponse, LatLng, SearchResponse } from "./types";

export type UserLocation = LatLng & { label: string; kind: "gps" | "typed"; typedText?: string };
export type Problem = ApiError["error"];
export type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; response: SearchResponse; centre: LatLng; radiusKm: number }
  | { status: "error"; problem: Problem };

type Inputs = { query: string; radiusKm: number; location: UserLocation | null };

const OFFLINE: Problem = { code: "provider_down", message: "Could not reach this site. Check your connection and try again." };

async function post<T>(path: string, body: unknown, signal: AbortSignal): Promise<{ data: T } | { problem: Problem }> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    const json = await response.json();
    return response.ok ? { data: json as T } : { problem: (json as ApiError).error };
  } catch (error) {
    if (signal.aborted) throw error;
    return { problem: OFFLINE };
  }
}

/** The URL holds what can be shared. GPS coordinates are deliberately left out. */
function writeUrl({ query, radiusKm, location }: Inputs) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (location?.typedText) params.set("loc", location.typedText);
  params.set("r", String(radiusKm));
  window.history.replaceState(null, "", `?${params}`);
}

export function useNearbySearch(initial: { query: string; radiusKm: number; locationText: string }) {
  const [inputs, setInputs] = useState<Inputs>({ query: initial.query, radiusKm: initial.radiusKm, location: null });
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const [locating, setLocating] = useState(false);
  const [locationProblem, setLocationProblem] = useState<string | null>(null);

  // Refs hold the latest values so that handlers never act on stale ones.
  const latest = useRef(inputs);
  const searchAbort = useRef<AbortController | null>(null);
  const locationAbort = useRef<AbortController | null>(null);

  /** Applies a change and refetches. The previous request is aborted so it cannot overwrite this one. */
  const update = useCallback(async (change: Partial<Inputs>) => {
    const next = { ...latest.current, ...change };
    latest.current = next;
    setInputs(next);
    writeUrl(next);

    searchAbort.current?.abort();
    if (!next.query || !next.location) return setSearch({ status: "idle" });

    const controller = new AbortController();
    searchAbort.current = controller;
    setSearch({ status: "loading" });
    const { lat, lng } = next.location;
    try {
      const result = await post<SearchResponse>("/api/search", { query: next.query, radiusKm: next.radiusKm, lat, lng }, controller.signal);
      if (controller.signal.aborted) return;
      setSearch(
        "data" in result
          ? { status: "done", response: result.data, centre: { lat, lng }, radiusKm: next.radiusKm }
          : { status: "error", problem: result.problem },
      );
    } catch {
      // Aborted: a newer search has taken over.
    }
  }, []);

  const startLocating = useCallback(() => {
    locationAbort.current?.abort();
    const controller = new AbortController();
    locationAbort.current = controller;
    setLocating(true);
    setLocationProblem(null);
    return controller;
  }, []);

  const locateByText = useCallback(
    async (text: string) => {
      const controller = startLocating();
      try {
        const result = await post<GeocodeResponse>("/api/geocode", { text }, controller.signal);
        if (controller.signal.aborted) return;
        setLocating(false);
        if ("problem" in result) return setLocationProblem(result.problem.message);
        const { lat, lng, label } = result.data;
        await update({ location: { lat, lng, label, kind: "typed", typedText: text } });
      } catch {
        // Aborted: a newer location was chosen.
      }
    },
    [startLocating, update],
  );

  const locateByGps = useCallback(() => {
    const controller = startLocating();
    const fail = (message: string) => {
      if (controller.signal.aborted) return;
      setLocating(false);
      setLocationProblem(`${message} Type your area or city instead.`);
    };
    if (!navigator.geolocation) return fail("This browser cannot share your location.");

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (controller.signal.aborted) return;
        setLocating(false);
        void update({ location: { lat: coords.latitude, lng: coords.longitude, label: "Your current location", kind: "gps" } });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) fail("Location access is blocked.");
        else if (error.code === error.TIMEOUT) fail("Finding your location took too long.");
        else fail("Your device could not find its location.");
      },
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }, [startLocating, update]);

  // A shared link starts with its typed location, which then triggers the search.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !initial.locationText) return;
    started.current = true;
    void locateByText(initial.locationText);
  }, [initial.locationText, locateByText]);

  return { inputs, search, locating, locationProblem, update, locateByText, locateByGps };
}
