# CAL:BAZ 1.5.0 — sharper picture, fuller arenas, more gear

## Sharper image without a new GPU cost
- Low and Medium no longer render at half resolution: the Low preset base cap
  moved from 640px to 780px and Medium from 1,000px to 1,150px.
- Both presets now run a single-pass FXAA + light sharpen at present time, so
  edges stop looking stair-stepped when the internal frame is stretched.
- The surface atlas (`environment.webp`) gets mipmaps and up to 8x anisotropic
  filtering on upload, which removes the shimmering/speckled concrete and wood
  when walls are seen at a grazing angle. One-time upload cost only.
- Low `details:0` geometry is unchanged; the extra props below are the only
  new triangles and only the four large arenas receive them.

## The four large arenas are no longer empty rooms
Causeway Nine, Kiln Row, Beacon Reach and Salt Lab each gained six landmarks
from their own kit (pump/bulk/panel, press/sluice, receiver/bulk, tanks) plus
six cover crates and five extra lamps. Sightlines are broken up, the holdout floor still passes the
reachability audit for all 15 arenas, and the four menu cards were re-shot
in-engine (corner room with the landmark and checker/grate floor in view).

## New weapons (34 total, 25 wall racks)
- Sable 12 — automatic scattergun, 1,985 on the wall.
- Pike 30 — semi-auto rifle, 2,175 on the wall.
- Wisp — machine sidearm, mystery box.
- Anvil — heavy slugger, mystery box (weighted twice).

## New perks and a third tactical
- Deadeye — headshots deal 35% more damage (1,700).
- Grit — take 18% less damage once armor is gone (1,600).
- Snare Canister — a third tactical throwable. Enemies standing in the purple
  cloud are slowed to 42% speed for 6.5 seconds. Restock fills every canister
  to a cap of 2; HUD reads `2F 1S 1N`.

## Fixes
- Tactical throw no longer dead-ends when the selected canister is empty: any
  canister still carried is thrown next.
- Restock no longer silently eats credits at the old 6-canister sum; it checks
  each canister individually, keeps the "Need N more credits" alert when a
  purchase fails, and caps every canister at 2.
- Flashbangs freeze the entire enemy update again, including barricade tearing
  and point-blank attacks, for the full stun duration.
- The inline favicon is back, so loading the game produces no 404, and Sapper's
  description matches the 20% armor/tactical/trap discount.

# CAL:BAZ 1.4.0 — bigger arenas, game modes and more guns

## New: four spacious arenas
Causeway Nine (freight dock), Kiln Row (brickworks), Beacon Reach (relay
station) and Salt Lab (research annex). Each is a 33x33 grid against the
existing 29: a central hall with four corner rooms set far apart and long
corridors between them, so crossing the floor is a real decision instead of a
few steps. The holdout stations, mystery boxes, perk machines and wall racks
are spread across all five sectors.

## New: three game modes
- **Survival** — the original fifty rounds, then extraction.
- **Horde** — endless waves with 30% more spawns and no finish line.
- **Blitz** — short prep, 75% heavier waves, 45% richer round bonuses.

Pick a mode on the Solo Survival screen next to the difficulty, and it carries
into the HUD, the round pacing and the result panel.

## New: eight weapons
Verdict 44 (heavy revolver), Gale 90 (high-rate SMG), Brig 74 (compact
carbine), Hammerhead (belt-fed support), Hailstorm (triple scattergun), Osprey
LR (semi-auto marksman) and Tor (breaching scattergun), plus the existing
arsenal. All eight are in the mystery box; seven are on wall racks, at prices
from 1,750 to 2,850.

## How the bigger maps stay cheap
The world mesh is now split into 9-unit chunks at build time and each chunk is
tested against the view frustum and the fog distance before it is drawn. On a
29-tile arena that is 32 chunks, of which 11–13 are submitted per view; a
33-tile arena adds grid space but only carved tiles build geometry, so the
per-frame cost stays flat. Measured on the new arenas: 11–13 chunks drawn, and
the Low preset world vertex count is unchanged.

## Verified
- All 15 arenas: every room reachable from spawn, every station beside open
  floor, every window facing open floor, no console errors.
- `audit.js` 8/8 and `audit2.js` 17/17 (reachability, racks, counters).


## Run it
```sh
cd cal-baz
python3 -m http.server 8000   # then open http://localhost:8000/
```

## New: COD:BOZ-style lobby
The start screen is now a mission-select lobby rather than a small box of
buttons: full-bleed command-room backdrop, oversized title, a numbered vertical
menu (deploy / operators / records / graphics / settings / field guide /
credits) with a highlighted Deploy row, a live arena card showing the next
deployment and your best round on it, and a status footer.

Closing the arena picker now refreshes the card, so the arena you chose is the
one shown on the lobby.

## New: three panels
- **Credits** — the real contributors, taken from the repository history, plus
  third-party licences and a plain statement that the game shares no assets
  with any commercial title.
- **Operators** — current loadout, armour, tacticals, lethals, specialist and
  scorestreak costs, and every field perk with its price.
- **Records** — best round, best kills, full clears and a per-arena table.

Contributor facts checked against the remote: the only authors in the history
are `999frv3` and `codex`. No other contributors exist on GitHub.

## Bugs fixed
1. **Scorestreak slots stayed "READY" after firing.** Readiness was not
   recomputed after the score was spent, so a slot sitting below its cost could
   still be fired for free. Readiness now derives from the score every time.
2. **The "Long Haul" perk sold a system that did not exist.** Its text promised
   "sprint costs no stamina" for 1200 credits, but the game has no stamina
   mechanic at all — the perk did nothing except shorten the melee lunge.
   It now gives 22% faster sprint and noticeably longer slides, and the
   description matches.
3. Mobile layout: the lobby collapses to one column under 860px with the arena
   card below the menu, and no horizontal overflow at 390px.

## Verified
`audit.js` — 8/8 (armour, smoke, tacticals, ultimate, vendor on all 11 arenas,
marker, live run, no console errors).
`audit2.js` — every interactable reachable on all 11 arenas, no wall racks
embedded in walls, counters stay finite.
Menu checks — 7 lobby rows, card populated, all six panels open, arena pick
propagates to the card, deploy works from the new markup.

## Graphics: walls, floors and zombies

The renderer gained real geometry rather than a colour tweak, and every addition
is gated by the quality preset's detail level, so the Low preset never pays for
detail it does not draw.

**Floors** — slab seams and a groove grid, per-tile grime and pitting, small
debris (bolts, glass, brass) placed deterministically so wear does not shimmer
between frames. Grates get cross-braces and bolt heads; boardwalks get
end-joints and nail heads; checker tile gets chipped and scuffed squares.

**Walls** — skirting with a stripe band, horizontal construction courses across
the upper wall, vertical damp streaks, an exposed panel edge and a chipped
corner patch. Door openings got a lighter lintel and jamb so they read as a
frame instead of a hole. All of it lies on the existing wall plane, so no
collision or navigation changed.

**Zombies** — belts with buckles, collars, hems, lapel edges, shoulder seams, a
torn underarm and a rib wound; heads gain a jaw, cheekbones, ears and a brow
ridge. Kinds keep their silhouettes, so the brute is still large and the hunter
still crouched.

**Corpses** — a killed zombie now leaves a body where it fell instead of
vanishing: torso, hips and head lying flat, slack limbs when the detail level
allows, a blood pool and a head wound, each rotated to its own yaw. Bodies are
capped at 5 on Low and 10 above, and clear after 26 seconds, so the floor never
becomes a pile of geometry.

### Measured cost
World geometry, one arena, before → after:

| Preset | Before | After | Change |
|---|---|---|---|
| Low | 93,750 | 93,750 | none |
| Medium | 95,622 | 151,278 | +58% |
| High | 95,814 | 171,504 | +79% |
| Ultra | 95,814 | 183,252 | +91% |

Per-zombie geometry at Low detail rose 15% (9,744 → 11,256 vertices for six
kinds), which is a small per-frame cost. Medium and above roughly double, which
is the point of the higher presets.

### Verified for this change
- All 44 combinations of 11 arenas × 4 presets build without throwing.
- `audit.js` 8/8, `audit2.js` all arenas reachable with sane counters, no
  console errors.
- Screenshots recaptured in `artifacts/after/` (menu, deployment, in-game,
  horde, zombie line-up, wall detail).

### A bug this work introduced and fixed
While adding the wall detail I broke the door-opening code path: one plane call
passed six arguments against a five-parameter function, so a number landed in
the colour slot. That threw on the first arena and stopped the game from
starting at all. It is fixed and the build is now checked on every arena and
preset.

## Not done — be aware
- **I cannot see rendered images.** The geometry is verified structurally (it
  builds, it is measured, the game runs), but whether it actually *looks* more
  realistic is a judgement I cannot make. Please look at `artifacts/after/` and
  tell me what still reads as flat or fake.
- Bodies are static after they fall; they do not tumble or settle on stairs.
- The GitHub release workflow still has never executed for real.
