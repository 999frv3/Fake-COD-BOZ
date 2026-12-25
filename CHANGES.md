# CAL:BAZ 1.5.0 — fifteen arenas, three modes, more gear

This release rolls up everything added since 1.2.1: four large arenas, three
game modes, fourteen new weapons, new perks and tacticals, two bosses, a
service record, a rebuilt lobby, and a substantial graphics pass. The
intentionally misspelled parody map names are untouched.

## Arenas — fifteen in total

Alongside the original eleven arenas are four 33x33 holdouts:

- **Causeway Nine** — freight dock
- **Kiln Row** — brickworks
- **Beacon Reach** — relay station
- **Salt Lab** — research annex

Each has a central hall and four corner rooms joined by long corridors, with
holdout stations, mystery boxes, perk machines and wall racks spread across all
five sectors. Each large arena also gained six kit-specific landmarks, six cover
crates and five extra lamps, and their menu cards were re-shot in-engine.

## Three game modes

- **Survival** — fifty rounds, then extraction.
- **Horde** — endless waves with 30% more spawns and no finish line.
- **Blitz** — shorter prep, 75% heavier waves and 45% richer round bonuses.

Choose a mode on the Solo Survival screen next to the difficulty; it carries
through the HUD, spawn pacing, round bonuses and the result panel.

## Weapons and gear

- **37 weapons** (35 firearms and 2 knives), with **25 wall racks**.
- **14 new weapons since 1.2.1:** Verdict 44 revolver, Gale 90 SMG, Brig 74
  carbine, Hammerhead belt-fed support, Hailstorm triple scattergun, Osprey LR
  marksman, Tor breaching scattergun, Sable 12 auto scattergun, Pike 30 rifle,
  Wisp machine sidearm, Anvil heavy slugger, and the wonder weapons Stormvein,
  Rift Cannon and Hoarfrost Coil.
- **3 new perks** (9 total): Deadeye (+35% headshot damage), Grit (18% damage
  reduction once armor is gone) and Riot Plating (+2 armor plates; each plate
  stops a whole hit).
- **2 new tacticals** (4 total): the Snare Canister slows enemies inside its
  purple cloud to 42% speed for 6.5 seconds; the Barricade Kit deploys a
  physical lane blocker that the horde must hack apart.
- **4 new kill drops** (10 total): Deep Freeze, Frenzy, Blind Spot and Jackpot,
  joining Max Ammo, Double Credits, Overcharge, Repair Kit, Surge and Box Rush.
- **5 new enemy types** (11 total): Crawler, Bloater, Mute, and the bosses
  Warden (every tenth round) and Pale Matriarch (every twentieth round).

## Progression and records

- **Service record** persisted between runs: 20 ranks from Recruit to Legend,
  with deployment bonuses at rank 5 (one armor plate), rank 10 (a Snare
  Canister) and rank 15 (500 starting credits).
- **Weapon camos**: Riverbed, Gilded, Kiln, Floodlight and Blight unlock from
  kills and headshots and can be equipped in Records.
- **Contracts**: three objectives are picked each run from a pool of ten and
  pay XP and credits on completion.
- **Intel caches**: three per arena. Finding all three unlocks that arena's
  supply cache — +600 starting credits and a free first mystery-box roll.
- **New lobby and panels**: a mission-select lobby with live arena card and
  menu rows for Deploy, Operators, Records, Graphics, Settings, Field Guide and
  Credits. Operators shows loadout, gear and perk prices; Records shows best
  round, kills, clears and per-arena history; Credits lists contributors and
  third-party licenses. The mobile layout collapses cleanly with no overflow.

## Graphics and performance

- **More geometry at higher detail:** floor seams, grooves and deterministic
  debris; wall skirting, courses, damp streaks and chipped corners; door
  lintels and jambs; zombie belts, collars, hems, facial structure and wounds;
  and persistent corpses with blood pools (capped at 5 on Low and 10 above,
  cleared after 26 seconds). Low keeps its previous world vertex count.
- **Chunked world rendering:** map geometry is split into 9-unit chunks and
  culled against the view frustum and fog distance, keeping the large arenas
  cheap to draw.
- **Sharper Low and Medium:** the base width caps moved from 640px to 780px
  and 1,000px to 1,150px, with single-pass FXAA plus a light sharpen at present
  time.
- **Cleaner atlas sampling:** `environment.webp` now gets mipmaps and up to 8x
  anisotropic filtering on upload, reducing shimmer on grazing-angle walls.

## Fixes

- Scorestreak readiness is recomputed after spending, so unaffordable tiers no
  longer remain marked READY.
- Long Haul now grants 22% faster sprint and longer slides; its description
  matches. Sapper's description matches the real 20% armor/tactical/trap
  discount.
- Throwing a tactical falls through to any other stocked canister instead of
  dead-ending on an empty slot.
- Restock caps each canister individually at 2, charges per restock, and keeps
  the "Need N more credits" alert when a purchase fails.
- Flashbangs freeze the entire enemy update — movement, barricade tearing and
  point-blank attacks — for the full stun duration.
- Repairs feed the specialist ultimate meter as well as the credit payout.
- Every arena has a resupply vendor; stations, traps, wall racks and kiosks are
  placed on reachable, non-overlapping floor.
- Restored the inline favicon so loading produces no 404.
- Fixed mobile lobby horizontal overflow below 860px.

## Run it

**Web:** serve the repo root over HTTP (opening via `file://` can block asset
loads) and open the page:

```sh
python3 -m http.server 8000
# http://localhost:8000/
```

**Desktop:** download the archive for your OS from this release, extract the
whole archive, then launch:

| System | Launch |
| --- | --- |
| Windows x64 | `Last Signal.exe` |
| Linux x64 | `last-signal` |
| macOS Apple Silicon or Intel | `Last Signal.app` |

Check downloads against `CAL-BAZ-SHA256SUMS.txt`.

## Verified

- `audit.js`: 11/11 checks pass with no console or page errors (vendors,
  armor, tactical fallthrough, streak spend, flash stun, restock, ultimate
  charge, smoke, drop marker, live gameplay).
- All 15 arenas load cleanly with one vendor each; stations are reachable and
  no console errors appear during a browser smoke pass.
- Desktop payloads for Linux x64, Windows x64, macOS arm64 and macOS x64 are
  built from this source at version 1.5.0 and verified against their SHA-256
  checksums.
