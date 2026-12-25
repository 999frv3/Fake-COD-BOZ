# Project notes

CAL:BAZ is a plain static WebGL game (no build step): serve the repo root over HTTP.
Scripts load in order: `data.js` (weapon/perk/enemy tables, map specs, map builder),
`fsr1.js`, `renderer.js` (all geometry + shaders), `game.js` (state, input, HUD, menus).
Bump the `?v=` query strings in `index.html` after editing CSS/JS so browsers reload them.

## Conventions
- Enemy tuning lives in `ENEMY_STATS` (data.js); the renderer derives coats from it.
- New maps/perk kiosks must be placed with checks for doors, windows, crates and the spawn tile
  (see `addPerkKiosk`); overlapped props become unreachable.
- `window.game` is set on start for debugging and the smoke tests.
- Low-end path: quality `low` skips streaks/tactical props and uses smaller particle caps.

## Verified
Headless Chromium (swiftshader) run covers: arena select, deploy, rounds to 12 with
walker/runner/soldier spawns, shot damage + kills + streak/ultimate charge,
armour soak, UAV, munitions drop pickup, sentry turret kills, flashbang, HUD readouts.

## Round 2 fixes (verified)
- Screamer now uses an independent roll; all six kinds are reachable.
- `combatCredits` is the single source of credit + streak + ultimate gain. Take Gum
  doubles credits only when a Double Credits pickup isn't already active.
- `updateBoxMarker` must not hide the marker while a munitions drop is live it
  owns the element (guard returns early instead of setting `hidden`).
- Sentry, drop crate, smoke and flash props are skipped entirely at `low` detail.

## Audit fixes (v1.2.1, verified)
- Armour plates absorb the full hit; never leak damage into health.
- `smokeAt()` is the only source of smoke concealment and is checked inside
  `updateEnemies` when refreshing `e.sees`. Smoke props alone do nothing.
- Ultimate gain is ~6.8% per walker bounty; keep it in `combatCredits` only.
- The bench-side vendor needs a 0.6-tile clear square. If you change the annex
  rooms or the `upgrade` station, re-run `node audit.js` — the placement search
  tries twelve offsets and every arena must still report one vendor.
- `audit.js` drives the real game headlessly and asserts each of these; run it
  after touching combat, tacticals, streaks or station placement.

## Large arenas and modes (v1.4.0, verified)
- Map size comes from `spec.size` in `buildMap`; only carved tiles build
  geometry, so an empty 33x33 grid costs nothing. Don't "optimise" by shrinking
  the grid — spread the rooms instead.
- The world mesh is split into 9-unit chunks in `Renderer.uploadChunks` and
  culled in `drawChunks` by frustum + `drawDistance` (1.55 x map size, max 52).
  Any new world geometry must be pushed through the same builder to be chunked;
  drawing `staticBuffer` directly bypasses the culling.
- `MODES` holds all pacing numbers (`spawn`, `credits`, `prep`, `break`,
  `rounds`). `startRound` and the round-clear branch read them; keep Blitz and
  Horde working by never hardcoding 50 or the wave size again.
- Wall prices must stay sorted ascending in `WALL_STOCK`; the rack UI and the
  mystery box read `BOX_POOL` directly.

## v1.5.0 notes (verified)
- Graphics presets Low=.60/780px, Medium=.80/1150px; both use fxaa + soft
  sharpness. Atlas upload now generates mipmaps + anisotropy (guarded).
- spreadArena takes `equipment`, `landmarks`, `cover` from cfg. 6 cover crates
  + 5 lamps shared by the 4 big arenas.
- Weapons 34 (WALL_STOCK 25, ascending cost), PERKS 8 (deadeye, grit),
  TACTICALS 3 (snare slows enemies to .42 via slowAt(); restock per-canister cap 2).
