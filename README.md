# Ratargul BD — Bangladesh's Freshwater Swamp Forest

Offline, bilingual (English / বাংলা) guide and trip planner for
**Ratargul Swamp Forest** — the only freshwater swamp forest of its kind
in Bangladesh, in Gowainghat, Sylhet, about 26 km from Sylhet city.
The flooded forest, its seasons, its trees and wildlife, and a boat
planner, in one page that works from `file://` with zero network requests.

## What it is

- **Guide** — what Ratargul is, the area breakdown (3,325.61-acre wider
  wetland vs the 504-acre dense core declared a Special Biodiversity
  Conservation Area on 31 May 2015), a "why it floods" explainer
  (monsoon rain, the Gowain River, Chengir Khal), 6 verified facts with
  sources, and an 8-term glossary (ghat, traller, Chengir Khal, hijol,
  koroch, watchtower…).
- **Seasons** — a 12-month water calendar (High Jul–Oct, Falling Nov–Feb,
  Low Mar–May, Rising Jun) with a month picker showing the expected
  water-depth band, boat vs walk, and what to expect; plus a countdown
  to the next high-water season (1 July). Where sources disagree on the
  best-months range (July–October vs May–October), both are shown.
- **Trees & Wildlife** — 8 species cards (hijol, koroch, kadam, jarul,
  murta, waterbirds, monkeys, water monitor) with EN/BN search, type
  filter (tree / plant / bird / mammal / reptile), and favourites.
- **Boat Planner** — pick a ghat (Majher / Chourangi / Motor), group size
  1–8, student count → an estimated cost from the figures reported in
  November 2025 (entry Tk 57.50/person, Tk 30 students; boat about
  Tk 750 from Majher/Chourangi, about Tk 850 from Motor). A small boat
  holds 3–5 people, so a group of 6–8 needs 2 boats — the estimate
  counts that. All costs are labelled as estimates; confirm on the day.
- **Checklist** — 8-item pre-trip checklist (confirm the water level
  with the boatman, go with a local guide, life jacket, waterproof bag,
  cash, arrive early…) with a scored verdict (ready / almost / not yet).
- **Quiz** — 10 questions drawn only from the verified facts on the
  page, shuffled every time, with a fact after every answer and a
  persisted best score.
- **My Visit** — a sighting log (species / date / ghat / note,
  validated), favourites, and JSON export / strict import / typed-DELETE
  erase. Everything is stored in `localStorage` only.

## Stack

Plain HTML + CSS + JavaScript. No framework, no build step, no network
requests. Tests are plain Node (`node tests/test.js`) and a raw-CDP
headless-Chrome smoke test (`node tests/smoke.js [width] [height]`).

## Prerequisites

Any modern browser. For tests: Node.js 18+ and the headless Chrome shell
used by the smoke test (see `tests/smoke.js` for the path).

## Run

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Tests

```sh
node tests/test.js        # unit tests: 20 checks, 415 assertions
node tests/smoke.js 1280 900   # desktop smoke (headless Chrome)
node tests/smoke.js 390 844    # mobile smoke (headless Chrome)
```

Real results (11 December 2026): unit tests 20/20 checks, 415
assertions, ALL PASS. Desktop smoke PASS, mobile smoke PASS — 0 console
errors, 0 failed requests, 0 non-file network requests, no horizontal
overflow at either width. Hand-verified in the smoke run: season picker
July → 6–9 m, Boat only, High; March → walk in parts; planner 4 people
Majher → Tk 980 and 6 people Motor + 2 students → Tk 1990 with 2 boats;
group 9 → validation error; checklist 2/8 → plan verdict and 8/8 →
"Ready to go!"; quiz correct answer advances to question 2; favourite
+ sighting persist after reload; wrong-app import rejected; Bangla
toggle shows Bengali digits. Screenshots read back by hand.

## Facts and sources

Every dated or numbered fact was verified 11 December 2026:

- Ratargul Swamp Forest, Fatehpur Union, Gowainghat Upazila, Sylhet —
  about 26 km from Sylhet city, south bank of the Gowain (Goain)
  River, fed via Chengir Khal; the only freshwater swamp forest of its
  kind in Bangladesh, called the "Amazon of Bangladesh" — Wikipedia.
- Wider wetland 3,325.61 acres (about 1,346 ha); dense core about 504
  acres (about 204 ha), declared a Special Biodiversity Conservation
  Area on 31 May 2015 — Wikipedia.
- Monsoon water 6–9 m (20–30 ft) deep, trees submerged 4–7 months a
  year; about 3 m in other months; the forest never fully dries —
  Wikipedia.
- Sylhet records about 4,162 mm average annual rainfall — the wettest
  corner of Bangladesh — Sylhet rainfall records.
- Explore only by small local wooden boat (poled/paddled; engine boats
  "traller" for the approach). Boat ghats: Majher, Chourangi, Motor.
  A watchtower stands inside the forest; Forest Department permission
  and a local guide are required — Wikipedia; travel guides.
- Hijol (*Barringtonia acutangula*) and koroch (*Pongamia pinnata*)
  dominate; also kadam, jarul, murta (cane) and reeds. Wildlife:
  waterbirds, monkeys, water monitors, wetland fish, otters —
  Wikipedia.

## Limitations

- Boat and entry costs are figures **reported in November 2025**
  (bdnews24 via guides): entry Tk 57.50/person, Tk 30 students; boat
  about Tk 750 from Majher/Chourangi Ghat, about Tk 850 from Motor
  Ghat. They are labelled as estimates in the app — confirm with the
  boatman on the day. No other prices, no phone numbers and no opening
  hours are listed anywhere — they change.
- Best-months ranges differ between sources (July–October vs
  May–October); the app shows both and says so instead of picking one.
- Water depths are typical bands — the water level on the day decides
  the real season; the checklist says to confirm it with the boatman.

## Status

Built and tested locally 11 December 2026 (factory run #602). Offline
single-page app; no server, no accounts, no tracking.
