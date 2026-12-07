# Project notes

CAL:BAZ is a plain static WebGL game (no build step): serve the repo root over HTTP.
Scripts load in order: `data.js` (weapon/perk/enemy tables, map specs, map builder),
`fsr1.js`, `renderer.js` (all geometry + shaders), `game.js` (state, input, HUD, menus).
Bump the `?v=` query strings in `index.html` after editing CSS/JS so browsers reload them.

## Conventions
- Enemy tuning lives in `ENEMY_STATS` (data.js); the renderer derives coats from it.
- New maps/perk kiosks must be placed with checks for doors, windows, crates, pillars,
  traps, equipment, the spawn tile and void cells (see `addPerkKiosk` and
  `placeWallRacks`). Overlapped props become unreachable.
- `window.game` is set on start for debugging and the smoke tests.
- Low-end path: quality `low` skips streak hardware (drop crate/sentry) and uses
  smaller particle caps; tactical smoke/flash visuals stay on because they carry
  gameplay information.
- The resupply vendor is placed beside the `upgrade` station by `buildMap`; never
  hard-code a vendor position in a map spec.

## Verified
Headless Chromium (swiftshader) run covers: arena select, deploy, rounds with
walker/runner/soldier/screamer spawns, shot damage + kills + streak/ultimate charge,
armour soak, UAV, munitions drop pickup, sentry turret kills, flashbang, HUD readouts,
all 11 arena builds, and station interaction for every station type.

## Round 2 fixes (verified)
- Screamer now uses an independent roll; all six kinds are reachable.
- `combatCredits` is the single source of credit + streak + ultimate gain. Take Gum
  doubles credits only when a Double Credits pickup isn't already active.
- `updateBoxMarker` must not hide the marker while a munitions drop is live — it
  owns the element (guard returns early instead of setting `hidden`).
- Sentry, drop crate props are skipped entirely at `low` detail.

## Audit fixes (v1.2.1, verified)
- Armour plates absorb the full hit; never leak damage into health.
- `smokeAt()` is the only source of smoke concealment and is checked inside
  `updateEnemies` when refreshing `e.sees`. Smoke props alone do nothing.
- Ultimate gain is ~6.8% per walker bounty; keep it in `combatCredits` only.
- Flash stun is checked before barricade tearing and the point-blank attack, and
  it `continue`s the enemy update. Do not move that check below the attack block.
- `activateStreak` recomputes `streaks.ready` after the spend. The tier that was
  fired is cleared; higher tiers below their cost must not stay READY.
- Tactical restock caps flash and smoke at 3 each and returns immediately when
  `spend()` fails, so the “Need N more credits” alert is never overwritten.
- The bench-side vendor needs a 0.6-tile clear square. If you change the annex
  rooms or the `upgrade` station, re-run `audit.js` — the placement search tries
  twelve offsets and every arena must still report one vendor.
- Station placement is validated for all arenas: open cell, reachable with doors
  open, no overlap with obstacles/doors/window spawns, and 16 wall racks whose
  approach is clear of windows.
- Long Haul changes slide duration/recovery/speed; Sapper's copy matches the
  armour/tactical/trap discount. Arc-trap labels use `benchPrice()` too.
- Repairs call `combatCredits(15)`, so they charge the specialist meter as the
  help text promises.
- `updatePickupMarker` respects wall occlusion; `findDeploySpot` uses prop
  collision. Both keep the munitions drop readable and out of scenery.
- `audit.js` drives the real game headlessly and asserts each of these; run it
  after touching combat, tacticals, streaks, stations or the HUD.
