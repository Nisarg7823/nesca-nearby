# Phase plan

One branch per phase. Each is pushed, checked, merged to `main` with a merge commit, then deployed.

| # | Branch | What it delivers | Done when |
|---|---|---|---|
| 1 | `phase-1-foundation` | Next.js app, docs, empty deployment | Public URL loads |
| 2 | `phase-2-osm-search` | Query parsing, categories, geocoding, OpenStreetMap search API, unit tests | API returns real places without any key |
| 3 | `phase-3-search-ui` | Location, search, radius, result list, Leaflet map, shareable URL | Whole journey works in a browser |
| 4 | `phase-4-google` | Google Text Search and Geocoding, Google map, automatic fallback | Unit tested; live check once a key exists |
| 5 | `phase-5-hardening` | Rate limit, input caps, failure messages, privacy page | Each failure has its own message |
| 6 | `phase-6-verify-docs` | Live tests locally and on the deployment, README, TESTING | Every result recorded, including failures |

## Design

```
browser --POST /api/geocode--> Google Geocoding v4 -> Nominatim
        --POST /api/search --> Google Text Search  -> OpenStreetMap (Overpass -> Photon)
```

- Every source implements the `Provider` interface in `src/lib/types.ts`.
- The search route tries providers in order and reports which one answered and why.
- A result set comes from one source only, so each map shows only its own source's data.
- GPS coordinates are sent by POST and never put in the URL.
