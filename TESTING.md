# Test record

31 December 2026. "Live" is https://nesca-nearby-orpin.vercel.app, opened without a login.

Unit tests: 43 pass (`npm test`). Mock data exists only there.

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
| **Google results with a valid key** | **Not run** | **Not run** | Needs a key |
| **Google map** | **Not run** | **Not run** | Needs a key |

## Service availability

- Overpass (Private.coffee): 3 of 25 direct requests succeeded. The rest were HTTP 504.
- Photon answered whenever it was asked in these tests, locally and from Vercel.
- Uncached live searches took over 9 s when Overpass hung. After giving it a 3 s head start, they took 1.3 to 3.5 s.
