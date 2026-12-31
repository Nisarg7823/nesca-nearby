# Nearby

Say what you need in plain words, set a location, and see real businesses and services around it.

**Live:** https://nesca-nearby-orpin.vercel.app
([pharmacies in Hyderabad](https://nesca-nearby-orpin.vercel.app/?q=pharmacies+near+me&loc=Hyderabad&r=5), [coffee in Adelaide](https://nesca-nearby-orpin.vercel.app/?q=coffee+open+now&loc=Adelaide&r=5))

All results come from live map services. There is no sample data in the app.

## How it works

```mermaid
flowchart LR
  B[Browser] -->|typed location| G[/api/geocode/]
  B -->|query, radius, coordinates by POST| S[/api/search/]
  G --> N[Nominatim]
  G -. if it fails or finds nothing .-> GG[Google Geocoding]
  S --> GP[Google Places]
  S -. no key, quota or failure .-> O[Overpass]
  O -. busy or slow .-> P[Photon]
```

One source answers each search, and the page says which one, when, and why a backup was used. Google results are drawn only on a Google map, OpenStreetMap results only on a Leaflet map.

| Where | What |
|---|---|
| `src/lib/query.ts`, `categories.ts` | Turn a sentence into search text, a filter and a map category |
| `src/lib/search.ts` | Tries providers in order |
| `src/lib/providers/` | One file per data source, behind the `Provider` interface |
| `src/lib/useNearbySearch.ts` | Browser state, aborting old requests, shareable URL |

## Run it

Needs Node 22.

```bash
npm install
cp .env.example .env.local   # optional
npm run dev
npm test
```

Every key is optional. With none, the app runs on OpenStreetMap.

| Variable | Without it |
|---|---|
| `GOOGLE_MAPS_SERVER_KEY` | Google search is off; OpenStreetMap answers |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | Google results show as a list with no map |
| `CONTACT_EMAIL` | OpenStreetMap services see the app name but no contact |

### Google key settings

Use two keys if you have a billed project:

- **Server key:** restrict to Places API (New) and Geocoding API. Cap Text Search and Geocoding at about 100 requests a day each.
- **Browser key:** restrict to Maps JavaScript API and to your site's address. Cap daily map loads.

A free Maps Demo Key also works for both, at 100 requests a day per API. The browser key is visible to anyone, so sharing one key lets a visitor spend the server's quota too.

## Limits

- OpenStreetMap coverage varies. It lists two pharmacies within 5 km of one central Ahmedabad point.
- Without Google, "open now" cannot be confirmed, and the page says so.
- The rate limit and the one-per-second Nominatim spacing are per server instance, not global.
- Public OpenStreetMap servers are shared. Follow the [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) and [tile](https://operations.osmfoundation.org/policies/tiles/) policies, and move to a paid or self-hosted service before real traffic.

More: [decisions](DECISIONS.md), [test record](TESTING.md), [phase plan](docs/PLAN.md).
