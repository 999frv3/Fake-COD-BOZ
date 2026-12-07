# CAL:BAZ 1.2.1 — audit, fixes, and verification

This release carries the full 1.2.0 content (new armour, tacticals, scorestreaks,
specialist ultimate, resupply vendors, gum machine, soldier/screamer enemies and
the expanded station layouts) and finishes the bug pass on top of it. The
intentionally misspelled parody map names are untouched.

## Run it

The game is a static WebGL page with no build step, but it must be served over
HTTP — `file://` blocks asset loads in some browsers.

```sh
cd cal-baz
python3 -m http.server 8000
# then open http://localhost:8000/
```

Click **Solo survival**, pick an arena, **Deploy**.

## Bugs found and fixed

| # | Defect | Fix |
| --- | --- | --- |
| 1 | Armour plates leaked 15% of every hit into health | A plate now stops the entire hit |
| 2 | Smoke canisters rendered but concealed nothing | `smokeAt()` breaks enemy line of sight inside a cloud |
| 3 | Ultimate gained ~1% per kill (~95 kills for one Overdrive) | ~6.8% per kill, so roughly every 14–20 kills |
| 4 | 8 of 11 arenas had no resupply vendor | Placement searches 12 offsets with a tighter clash radius |
| 5 | Tactical key did nothing when that canister was empty | Throws the stocked type in the same keypress |
| 6 | Munitions-drop marker stuck on screen | Hides behind the camera, through walls, or on expiry |
| 7 | Sentry reload used a hardcoded `1/120` | Uses `SIMULATION_STEP` |
| 8 | Stale `?v=` cache-busting after edits | Bumped for the edited files |
| 9 | Missing favicon produced a console 404 on every load | Inline SVG favicon, so headless and browser consoles stay clean |
| 10 | Flashbanged enemies could still attack at point-blank range | Stun now stops the whole enemy update, including attacks and barricade tearing |
| 11 | Spending a scorestreak left higher tiers marked READY | Readiness is recomputed after the spend, and the sentry cannot be redeployed while active |
| 12 | Vendor restock could raise tacticals above 3+3 and overwrite the “Need credits” message | Each canister is capped at 3 and failed purchases return before announcing anything else |
| 13 | Several kiosks, traps, boxes and racks overlapped crates, pillars, doors or window spawns | All 11 arenas re-placed and checked for reachability, clearance and wall-rack placement |
| 14 | Long Haul promised a stamina system that did not exist; Sapper said repairs were cheaper | Long Haul now gives longer, faster slides and a shorter cooldown; Sapper advertises the armour/tactical/trap discount it actually gives |
| 15 | Munitions drops and the sentry could deploy inside props | Deployment uses full prop collision now |
| 16 | Arc-trap price label ignored the Sapper discount | Label and purchase both use the same discounted price |
| 17 | Repairs were described as ultimate charge but only paid credits | Repairs feed the same combat-credit path as kills, so they charge the specialist meter |
| 18 | README linked to a different repository for downloads | Points at `999frv3/Fake-COD-BOZ` |

Arena by arena, the 1.2.0 vendor bug looked like this:

```
relay, drydock, coldwater, meridian, breakwater,
nightward, mirewatch, ironworks          -> 0 vendors  (now all 11 have 1)
terminal, vault, sable                   -> 1 vendor
```

## Verify it yourself

`audit.js` ships in this archive and drives the real game in headless Chromium.

```sh
python3 -m http.server 3000 &
PLAYWRIGHT_PATH=/path/to/playwright \
CHROMIUM_PATH=/path/to/chrome \
node audit.js
```

Latest result — 11/11, no console or page errors:

```
PASS  every arena has a resupply vendor
PASS  armour absorbs the whole hit
PASS  tactical key falls through to the stocked type
PASS  spent streak clears every unaffordable tier
PASS  flashbang freezes enemies completely
PASS  vendor caps tacticals and reports a failed purchase
PASS  one kill gives a usable ultimate chunk :: got 6.8%
PASS  smoke conceals inside the cloud only
PASS  drop marker hides behind the camera
PASS  game keeps running with enemies
PASS  no console/page errors
```

The map builder was also checked separately for all 11 arenas: every station is
on walkable floor, every station is reachable once doors are open, every arena
has exactly one vendor, and no station overlaps a crate, pillar, door or window
spawn. A second browser smoke pass starts all 11 arenas and confirms the
renderer builds each map without errors.

## Things to try in the browser

- Buy an armour plate at the bench-side locker, then take a hit: health stays full.
- Throw a flashbang at a window and watch the whole group freeze.
- Throw smoke into a lane and stand in it — the horde loses track of you.
- Kill a handful of walkers and watch the ULT readout climb.
- Deploy on *Kal of the Dedd* (relay) and confirm the resupply locker is there.

## Not done

- Behaviour and placement are verified; **how the models look is not** — that needs your eyes.
- The GitHub release workflow has still never executed for real. There is no
  Electron download in this sandbox, so the first CI run is the true test.
- Balance outside the ultimate meter is untouched.
