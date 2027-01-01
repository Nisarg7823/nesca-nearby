# Test record

31 December 2026, with the Google checks added on 1 January 2027. "Live" is https://nesca-nearby-orpin.vercel.app, opened without a login.

Unit tests: 43 pass (`npm test`). Mock data exists only there.

## With a Google key (1 January 2027)

| Check | Local | Live | Result |
|---|---|---|---|
| Pharmacies near me, Ahmedabad | Pass | Pass | 20 within 5 km, 19 within 3 km |
| Then change to Hyderabad | API only | Pass | List and map replaced, 20 places |
| Coffee open now, Adelaide | Pass | API only | 20 places, each shown as open now |
| Somewhere to fix my phone screen, Adelaide | API only | API only | 17 places |
| Google map | Pass | Pass | Numbered pins and search centre drawn |
| Nonsense query | API only | API only | "xyzzy blorp" returned one real place called XYZ. Google guesses instead of saying it did not understand |
| Google location lookup | Direct call | Not run | Answered over IPv4. IPv6 timed out on the test network. Nominatim normally answers first |
| Daily limit reached | Not run | Not run | Should fall back to OpenStreetMap, as it does for a rejected key |
| 390 px width with the Google map | Not run | Not run | Checked only with the OpenStreetMap map |

"API only" means the search was checked through the server route, not in the browser. The first live request after the deploy still answered from the old version. The next six for the same search all used Google.

## Without a Google key (31 December 2026)

| Check | Local | Live | Result |
|---|---|---|---|
| Pharmacies near me, Ahmedabad | Pass | Pass | 1 to 2 places, depending on the exact centre. Correct but thin: that is all OpenStreetMap lists |
| Then change to Hyderabad | Pass | Pass | List and map replaced, 16 places |
| Coffee open now, Adelaide | Partial | Partial | 40 real cafés. OpenStreetMap could not confirm opening, and the page says so |
| Somewhere to fix my phone screen | Pass | Pass | Matched to phone shops: 1 in Hyderabad, 16 in Adelaide |
| Nonsense query | Pass | Pass | Says it was not understood and suggests categories |
| Nonsense location | Pass | Pass | "We could not find a place called…" |
| Location denied | Pass | Pass | Simulated by replacing the browser's location call, not with a real permission prompt |
| GPS coordinates stay out of the URL | Pass | Not run | Simulated position |
| No Google key | Pass | Pass | OpenStreetMap answers and the page says why |
| Google rejects the key | Pass | Not run | Used a fake key; got HTTP 400, fell back |
| Changing location during a search | Pass | Not run | The newer answer stayed |
| Over 30 requests a minute | Pass | Not run | 31st returned 429 |
| 390 px width | Pass | Pass | No sideways scroll |
| Keyboard | Pass | Partial | Local: Tab order and Enter. Live: Enter only |
| Repeat search | Pass | Pass | Served from cache in 0.4 s live |

## Service availability

- Overpass (Private.coffee): 3 of 25 direct requests succeeded. The rest were HTTP 504.
- Photon answered whenever it was asked in these tests, locally and from Vercel.
- Uncached live searches took over 9 s when Overpass hung. After giving it a 3 s head start, they took 1.3 to 3.5 s.
