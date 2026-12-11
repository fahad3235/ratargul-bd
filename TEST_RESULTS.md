# Ratargul BD — Test Results

Run #604, 11 December 2026, 15:00 slot. All tests run for real; nothing
invented.

## Unit tests — `node tests/test.js`

**20 checks, 415 assertions, ALL PASS.**

- i18n: EN/BN identical key sets, 106 keys, all non-empty.
- Facts: 6 cards, verified numbers present (only freshwater swamp
  forest, 26 km, 3,325.61 acres, 504-acre core, 31 May 2015, 6–9 m,
  4,162 mm, Gowain River, Chengir Khal).
- Area: 3,325.61 acres / 1,346 ha total vs 504 acres / 204 ha core,
  declared 31 May 2015; flood explainer cites Chengir Khal + 4,162 mm.
- Ghats: Majher/Chourangi Tk 750, Motor Tk 850, entry Tk 57.50,
  student Tk 30, boat capacity 5.
- Months: 12; high Jul–Oct, low Mar–May, rising Jun, falling Nov–Feb.
- Depth/access: Jul 6–9 m boat-only; Mar ~3 m boat + walk in parts;
  Jun 3–6 m rising.
- Countdown: 11 Dec 2026 → 1 Jul = 202 days; inside high season = 0;
  15 Nov → 1 Jul = 228 days.
- Cost estimator (hand-verified): 4 people Majher = Tk 980
  (750 + 4×57.50); 6 people Motor + 2 students = Tk 1990
  (2×850 + 4×57.50 + 2×30); 8 Majher = Tk 1960; 5 students
  Chourangi = Tk 900; 1 student Motor = Tk 880. Invalid ghat / group
  0 / group 9 / students > group all return errors.
- Species: 8 (hijol, koroch, kadam, jarul, murta, waterbirds, monkeys,
  water monitor); 4 trees, 1 plant, 1 bird, 1 mammal, 1 reptile.
  Scientific names checked: hijol *Barringtonia acutangula*, koroch
  *Pongamia pinnata*.
- Search/filter: "hijol" → 1, tree filter → 4, bird → 1, fav-only → 1,
  "zzz" → 0, Bangla "হিজল" → 1, "Pongamia" → 1.
- Sighting validation: future date / bad species / bad ghat / 201-char
  note rejected; 200-char note accepted.
- Import validation: wrong app / bad shape rejected; valid ratargul-bd
  export accepted.
- Checklist verdicts: 8/8 ready, 5/8 almost, 4/8 and below plan.
- Checklist: 8 items incl. life jacket, local boatman, water-level
  check, cash.
- Quiz: 10 questions, 4 options each, answer indices in range, facts
  present; 7 correct answers spot-checked.
- Glossary: 8 terms incl. Ghat, Traller, Chengir Khal, Special
  Biodiversity Conservation Area.
- No unlabelled prices/phones/hours: the only taka figures outside
  quiz distractors are the four reported Nov-2025 figures
  (Tk 57.50 / 30 / 750 / 850).
- Bengali digits: 123 → ১২৩; fmtNum respects lang.
- Shuffle: same elements, returns a copy.
- Source disagreement: May note + seasons intro name the Jul–Oct vs
  May–Oct range; guide states the disagreement policy.

Two test-expectation errors were found and fixed during the run (both in
the test file, not the app): falling-months order is 1,2,11,12 in data
order, and 15 Nov → 1 Jul is 228 days, not 229.

## Smoke tests — `node tests/smoke.js` (raw CDP, headless_shell-1187, file://)

### Desktop 1280×900 — SMOKE PASS (43 checks)

### Mobile 390×844 — SMOKE PASS (43 checks)

Both widths, 0 console errors, 0 failed requests, 0 non-file network
requests (12 file:// requests), no horizontal overflow.

Hand-verified flows (both widths):

- Hero stats 6 / 3,325.61 / 6–9 m / 3; 6 fact cards carry the verified
  numbers; area table 3,325.61 vs 504, 31 May 2015; flood explainer
  names Chengir Khal + 4,162 mm; 8 glossary terms (Ghat, Traller,
  Chengir Khal).
- Season pill in December: "Water is low — check before you go" +
  "202 days to the next high-water season (1 July)".
- Season picker July → 6–9 m, Boat only, High; March → walk in parts.
  July month card is high (l3), March is low (l0).
- Species search "hijol" → 1 card; tree filter → 4; no-match message
  for "zzz"; all → 8.
- Planner: default 4 people Majher → Tk 980; 6 people Motor +
  2 students → Tk 1990 with 2 boats; group 9 → "Group size must be
  1–8" error.
- Checklist 2/8 → plan verdict; 8/8 → "Ready to go!".
- Quiz starts with 4 options; correct answer shows "Correct!" + fact;
  advances to question 2.
- Favourite Hijol star toggles on; sighting (2026-08-15, Hijol,
  Majher Ghat, "Trees in deep water") appears in the log; export JSON
  contains ratargul-bd + hijol; wrong-app import (shapla-bd) rejected,
  log untouched.
- Bangla toggle translates the tagline, shows Bengali digits in stats
  and Bangla species names.
- Favourite + sighting persist after a page reload.
- Screenshots `tests/smoke-1280x900.png` and
  `tests/smoke-390x844.png` read back by hand: clean deep-green hero,
  stats grid, countdown pill, tabs wrap cleanly at 390px, no clipping
  or overflow.
