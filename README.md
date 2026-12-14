# Thermocline — read the layer, land the fish

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/sw897636-web/best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/sw897636-web/best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A fishing game about the one line in the lake that matters: the **thermocline**,
the visible band where warm surface water gives way to cold. Every species
lives in one layer — warm above the band, cold below it, or hunting along its
edge — and the band itself moves with the spot you choose and the hour of the
day. Present your hook in the wrong water and nothing even looks at it.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No build step, no network requests, no libraries — hand-rolled canvas.

- **Hold SPACE / press the water** to charge a cast, release to throw.
- **W/S, arrow keys, or mouse wheel** set the hook's depth. Watch the depth
  gauge and the band: warm fish, edge fish and cold fish each want their layer.
- A nibble is `…?` — wait. When the bobber **plunges** and the `!` shouts,
  strike at once. Too eager or too slow and the fish is gone.
- **Hold to reel, let go when it surges.** The tension bar has a white limit
  tick: past it the line parts, and too much slack shakes the hook free.
  A surge turns the line and bar alarm-red with a `SURGE — let go!` warning,
  and a landed fish fills a brief landing card — the fish drawn big with its
  name, weight and coin value — before it settles into the ledger.
- **1/2/3** change spot (Reed Shallows, Thermocline Shelf, Deep Cold Hole) —
  each moves the band and changes who lives there.
- The dockside **ledger** counts your kept fish, logs the day, and prices it.
  Sell the catch, then spend coins in the **tackle shop**: rods that cast
  further and sink faster, baits that fish one layer, line that forgives slack.
- Days run 06:00–20:00. Dawn and dusk move the band and wake different fish;
  at last light over the Deep Cold Hole, the lanternfish light their lamps.
- Touch works too: press and hold the water, tap the ledger.

Species include sunperch and reedlings in the warm shallows, ember bream on
the layer line, frostfin and slate eels in the cold, dusk lanternfish — and
Old Thermos, who lives exactly on the line and is worth a day's wages.

## Entry layout

- `main.ts` — Node 22, standard library only; copies `game/` and
  `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
  `dossier.json` via `vendor/makefun-game.ts`.
- `game/` — the static game; source split by job under `game/src/`
  (`world`, `species`, `gear`, `fish`, `angling`, `render-scene`,
  `render-fish`, `render-ledger`, `input`, `audio`, `shots`, `rng`).
- `screenshots/` — four real browser renders; `?shot=cover|bite|shop|dusk`
  reproduces each pose deterministically.

Entered in the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).
MIT licensed.
