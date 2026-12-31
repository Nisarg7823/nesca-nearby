"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { MAX_TEXT, RADII_KM } from "@/lib/limits";
import { useNearbySearch } from "@/lib/useNearbySearch";
import { Results } from "./Results";

const QUICK_PICKS = ["Pharmacy", "Coffee open now", "ATM", "Fix my phone screen", "Supermarket", "Mechanic"];

const field = "min-w-0 flex-1 rounded-md border border-line bg-white px-3 py-2.5 text-base placeholder:text-muted";
const primary = "rounded-md bg-accent px-4 py-2.5 font-medium text-white hover:brightness-110";
const secondary = "rounded-md border border-line bg-white px-4 py-2.5 font-medium hover:border-accent";

export function NearbySearch({ initial }: { initial: { query: string; radiusKm: number; locationText: string } }) {
  const { inputs, search, locating, locationProblem, update, locateByText, locateByGps } = useNearbySearch(initial);
  const [locationText, setLocationText] = useState(initial.locationText);
  const [queryText, setQueryText] = useState(initial.query);

  const submitLocation = (event: FormEvent) => {
    event.preventDefault();
    if (locationText.trim()) void locateByText(locationText.trim());
  };
  const runQuery = (query: string) => {
    setQueryText(query);
    if (query.trim()) void update({ query: query.trim() });
  };
  const useGps = () => {
    setLocationText("");
    locateByGps();
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">What do you need nearby?</h1>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <form onSubmit={submitLocation}>
          <label htmlFor="location" className="font-medium">Where</label>
          <div className="mt-1.5 flex gap-2">
            <input id="location" className={field} value={locationText} maxLength={MAX_TEXT} autoComplete="off"
              placeholder="Area or city" onChange={(event) => setLocationText(event.target.value)} />
            <button className={secondary}>Set</button>
          </div>
          <button type="button" onClick={useGps} className="mt-2 py-1 font-medium text-accent underline underline-offset-4">
            Use my location
          </button>
          <p role="status" className="mt-1 text-sm text-muted">
            {locating
              ? "Finding that location…"
              : locationProblem
                ? <><span className="font-medium text-red-800">{locationProblem}</span>{inputs.location && ` Still using ${inputs.location.label}.`}</>
                : inputs.location
                  ? <>Searching around <strong className="text-ink">{inputs.location.label}</strong>{inputs.location.source === "google" && <span translate="no"> (Google Maps)</span>}</>
                  : "No location set yet."}
          </p>
        </form>

        <form onSubmit={(event) => { event.preventDefault(); runQuery(queryText); }}>
          <label htmlFor="query" className="font-medium">What</label>
          <div className="mt-1.5 flex gap-2">
            <input id="query" className={field} value={queryText} maxLength={MAX_TEXT} autoComplete="off"
              placeholder="Somewhere to fix my phone screen" onChange={(event) => setQueryText(event.target.value)} />
            <button className={primary}>Search</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_PICKS.map((pick) => (
              <button key={pick} type="button" onClick={() => runQuery(pick)}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-accent">
                {pick}
              </button>
            ))}
          </div>
        </form>
      </div>

      <fieldset className="mt-4 flex flex-wrap items-center gap-2">
        <legend className="sr-only">Search radius</legend>
        <span aria-hidden className="mr-1 text-sm font-medium">Within</span>
        {RADII_KM.map((radius) => (
          <label key={radius} className="cursor-pointer rounded-md border border-line bg-white px-3 py-1.5 text-sm has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
            <input type="radio" name="radius" className="sr-only" checked={inputs.radiusKm === radius} onChange={() => void update({ radiusKm: radius })} />
            {radius} km
          </label>
        ))}
      </fieldset>

      <Results search={search} hasLocation={inputs.location !== null} query={inputs.query} onSuggestion={runQuery} onRetry={() => void update({})} />
      <footer className="mt-10 flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-4 text-sm text-muted">
        <Link className="underline underline-offset-2" href="/privacy">Privacy and terms</Link>
        <a className="underline underline-offset-2" href="https://www.openstreetmap.org/fixthemap">Report a map problem</a>
      </footer>
    </main>
  );
}
