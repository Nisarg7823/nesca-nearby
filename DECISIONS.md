# Decisions

Newest last. Each entry is a choice and the reason for it.

1. **Photon added behind Overpass (31 Dec 2026).** The Private.coffee Overpass server answered 3 of 25 test requests; the rest were `504 server is probably too busy`. Lowering `maxsize` did not help. Photon (photon.komoot.io) serves the same OpenStreetMap data, allows project use with a fair-use throttle, and answered every test in about a second. Overpass stays first because it also returns opening hours.
2. **An empty OSM answer can be correct.** Overpass returned no pharmacies within 3 km of central Ahmedabad, which looked like a fault. Photon and Nominatim agreed: the nearest mapped ones are about 3.2 km and 4.2 km away. This is thin map coverage, so the app says so on empty results.
3. **No opening-hours fields from Google.** They move Text Search from the Pro tier to Enterprise. "Open now" uses the `openNow` request filter instead, so status is shown only when that filter was applied.
4. **Only successful, parsed OSM answers are cached.** Overpass can report a runtime error inside a 200 response, so caching the raw response would store failures.
5. **OSM queries use a centre rounded to about 100 m.** More cache hits, and a less exact position leaves the server. Distances still use the exact point.
6. **NOTE.md is not in the repo.** It goes with the submission, where AI use is disclosed.
7. **Commits use the GitHub no-reply address**, so no personal email is published here.
8. **Location text is looked up in Nominatim first, Google second.** Google coordinates may not be drawn on an OpenStreetMap map, and the Google demo key allows only 100 calls a day per API. If Google supplied the location, its pin is left off the OpenStreetMap map.
9. **Google results have no non-Google fallback map.** If the browser key is missing or rejected, the list still works and the map area says why it is empty.
10. **Overpass gets a 3 second head start, not 8.** On the deployment, searches took over 9 seconds when Overpass hung instead of refusing. Photon is now asked after 3 seconds. A slow Overpass answer is used only if Photon fails.
