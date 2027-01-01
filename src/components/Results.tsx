"use client";

import dynamic from "next/dynamic";
import type { Problem, SearchState } from "@/lib/useNearbySearch";
import { GOOGLE_PAGE_SIZE, MAX_RESULTS } from "@/lib/limits";
import type { Place, SearchResponse } from "@/lib/types";

// Leaflet needs the browser's window object, so it is never rendered on the server.
const OsmMap = dynamic(() => import("./OsmMap"), { ssr: false });
const GoogleMap = dynamic(() => import("./GoogleMap"), { ssr: false });

type Props = {
  search: SearchState;
  hasLocation: boolean;
  query: string;
  onSuggestion: (query: string) => void;
  onRetry: () => void;
};

export function Results({ search, hasLocation, query, onSuggestion, onRetry }: Props) {
  return (
    <section aria-label="Results" className="mt-6 border-t border-line pt-5">
      <p role="status" className="sr-only">
        {search.status === "loading" ? "Searching" : search.status === "done" ? `${search.response.places.length} results` : ""}
      </p>
      {search.status === "idle" && (
        <p className="text-muted">
          {!hasLocation ? "Set a location to start." : !query ? "Now say what you are looking for." : ""}
        </p>
      )}
      {search.status === "loading" && <p className="text-muted">Searching live map data. This can take a few seconds.</p>}
      {search.status === "error" && <ProblemMessage problem={search.problem} onSuggestion={onSuggestion} onRetry={onRetry} />}
      {search.status === "done" && <Answer {...search} />}
    </section>
  );
}

const PROBLEM_TITLES: Record<Problem["code"], string> = {
  invalid_input: "Check your search",
  location_not_found: "Location not found",
  not_understood: "We could not match that",
  rate_limited: "Too many searches right now",
  provider_down: "The map data service is not answering",
};

function ProblemMessage({ problem, onSuggestion, onRetry }: { problem: Problem } & Pick<Props, "onSuggestion" | "onRetry">) {
  return (
    <div role="alert">
      <h2 className="text-lg font-semibold">{PROBLEM_TITLES[problem.code]}</h2>
      <p className="mt-1 max-w-prose">{problem.message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {problem.suggestions?.map((suggestion) => (
          <button key={suggestion} onClick={() => onSuggestion(suggestion)} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-accent">
            {suggestion}
          </button>
        ))}
        {(problem.code === "provider_down" || problem.code === "rate_limited") && (
          <button onClick={onRetry} className="rounded-md bg-accent px-4 py-2 font-medium text-white">Try again</button>
        )}
      </div>
    </div>
  );
}

function Answer({ response, centre, radiusKm }: Extract<SearchState, { status: "done" }>) {
  const { places, source } = response;
  const capped = source === "osm" && places.length === MAX_RESULTS;
  return (
    <>
      <h2 className="text-lg font-semibold">
        {places.length === 0 ? `Nothing found within ${radiusKm} km` : `${capped ? "Nearest " : ""}${places.length} within ${radiusKm} km${capped ? "" : ", nearest first"}`}
      </h2>
      <SourceNote response={response} />
      {places.length === 0 ? (
        <p className="mt-3 max-w-prose">
          Try a wider radius or a different word.
          {source === "osm" && " OpenStreetMap is edited by volunteers and is thin in some areas, so there may be places it does not list."}
        </p>
      ) : (
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <ol className="order-2 divide-y divide-line lg:order-1">
            {places.map((place, index) => <PlaceRow key={place.id} place={place} number={index + 1} />)}
          </ol>
          <div className="order-1 h-72 lg:sticky lg:top-4 lg:order-2 lg:h-[32rem]">
            {source === "google" ? <GoogleMap places={places} centre={centre} /> : <OsmMap places={places} centre={centre} showCentre={centre.source !== "google"} />}
          </div>
        </div>
      )}
    </>
  );
}

function SourceNote({ response }: { response: SearchResponse }) {
  const time = new Date(response.fetchedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  return (
    <div className="mt-1 max-w-prose space-y-1 text-sm text-muted">
      <p>
        Source: <span translate="no">{response.service}</span>, fetched {time}.
        {response.source === "osm" && (
          <> © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></>
        )}
      </p>
      {response.source === "google" && response.places.length > 0 && (
        <p>Google gives up to {GOOGLE_PAGE_SIZE} matches per search, so there may be more nearby.</p>
      )}
      {response.interpretation && <p>{response.interpretation}</p>}
      {response.fallbackReason && <p>Using the backup source. {response.fallbackReason}</p>}
      {response.openNowRequested && !response.openNowApplied && (
        <p className="font-medium text-ink">This source cannot confirm what is open now, so all matches are shown. Check hours before you go.</p>
      )}
    </div>
  );
}

function PlaceRow({ place, number }: { place: Place; number: number }) {
  const distance = place.distanceKm < 1 ? `${Math.round(place.distanceKm * 1000)} m` : `${place.distanceKm.toFixed(1)} km`;
  return (
    <li className="flex gap-3 py-3">
      <span className="w-6 shrink-0 pt-0.5 text-right text-sm tabular-nums text-muted">{number}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-medium wrap-anywhere">{place.name}</h3>
          <span className="shrink-0 text-sm font-medium tabular-nums">{distance}</span>
        </div>
        <p className="text-sm text-muted">
          {place.category}
          {place.openNow && <span className="font-medium text-accent"> · Open now</span>}
        </p>
        <p className="text-sm text-muted">{place.address ?? "No address listed"}</p>
        {place.hours && <p className="text-sm text-muted wrap-anywhere">Listed hours: {place.hours}</p>}
        <a href={place.url} target="_blank" rel="noreferrer" className="text-sm text-accent underline underline-offset-2">
          View source<span className="sr-only"> for {place.name}</span>
        </a>
      </div>
    </li>
  );
}
