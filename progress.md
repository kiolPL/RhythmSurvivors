Original prompt: Build a video game in the survivors genre and rhythm genre. The rhythm mechanics are simple. You press space when a note goes over the circle area in the middle. The notes are all on a line coming from the right. Each note corresponds to a different weapon and when the appropriate note is hit the weapon is fired. Perfect notes generate bigger attacks. Each new weapon you acquire adds to the base song rhythm. Each weapon adds its own looping stem with a unique instrument.

## Progress
- Bootstrapping the project from an empty workspace as a single-canvas browser game with no build step.
- Target scope locked for v1: 4 rhythm weapons, 4 relic slots, one arena, one song grid, no meta progression.

## TODO
- Implement the full playable loop, including note judgments, enemies, level-up rewards, relics, and audio stems.
- Expose `window.render_game_to_text()` and `window.advanceTime(ms)` for automated checks.
- Run the bundled Playwright game client, inspect screenshots and state output, and fix the first issues it reveals.

## Implemented
- Single-canvas top-down arena with keyboard movement, note lane, rhythm judgments, contact damage, score, XP, and level-up pauses.
- Four weapons implemented: Kick Cannon, Snare Shards, Lead Lance, and Bass Bomb.
- Eight relic definitions implemented with four-slot inventory logic and three-tier ranks.
- Web Audio backing loop plus per-weapon synth stems on a shared tempo grid.
- Browser automation hooks exposed via `window.render_game_to_text()` and `window.advanceTime(ms)`.
- Local helper scripts added for static serving and bundled Playwright-client validation in this workspace.

## Verification
- `node --check .\game.js`
- `node .\run-playtest.js .\test-actions-smoke.json .\output\web-game-smoke-4`
  Smoke scenario validates gameplay rendering, note resolution, survival pressure, and clean client execution.
- `node .\run-playtest.js .\test-actions-survival.json .\output\web-game-survival`
  Longer scenario reaches the first level-up overlay.
- `node .\run-playtest.js .\test-actions-select-weapon.json .\output\web-game-select-weapon-2 2 150`
  Selection scenario confirms a second weapon can be acquired and its notes join the lane.

## Remaining Notes
- The longest selection scenario proved weapon acquisition but still leaves relic-slot cap and duplicate-tier behavior unverified by automation.
- Early-game balance is improved and testable now, but the run is still tough by around the 20-second mark for weak-input automation; manual play should still get another tuning pass.

## Documentation Updates
- Rewrote `GAME_MECHANICS.md` so it now treats the special note system as a first-class mechanic instead of a short future-note list.
- Added explicit rules for `Accent`, `Hold`, `Release`, and `Mash` notes, including loop-integration rules, weapon fit, future rollout, and system/data-shape implications.
- Document now also ties relics and future upgrades to the special note system so design and implementation can stay aligned.

## New Gameplay Pass (Special Notes + Mouse Aim)
- Reworked the prototype to use a 16-beat phrase loop and event-based note generation instead of static 8-beat weapon arrays.
- Implemented live special note types: `accent`, `holdStart`, `release`, and `mash`, each with dedicated resolution behavior.
- Added hold sustain state and release finisher behavior, plus mash burst windows with repeated `Space` hit scaling.
- Added remix phrase-loop system and arrangement growth rewards so progression keeps evolving after weapon cap.
- Directional weapons now use mouse targeting; cursor switches to `crosshair` and an on-screen reticle is rendered when directional weapons are active.
- Updated HUD, title text, lane drawing, and debug text output to reflect new rhythm systems.

## Validation Notes
- `node --check .\game.js` passes.
- Local `run-playtest.js` currently fails in this environment because it attempts to spawn a second server process while `4173` is already in use.
- Direct CLI Playwright launch also fails here with browser launch `EPERM`.
- Used built-in Playwright MCP checks against `http://127.0.0.1:4173` to validate state:
  - `render_game_to_text()` reports `loopBeats: 16`.
  - Directional weapons activate mouse reticle and `crosshair` cursor.
  - Special-note generation includes `holdStart`/`release` and `mash` (verified after advancing runtime state).
  - Arrangement choice appears in level-up rolls after weapon cap.

## Documentation Sync
- Rewrote `GAME_MECHANICS.md` to match current implementation, including mouse targeting, active special-note behavior, arrangement upgrades, remix loops, and updated data shapes.

## Gameplay Expansion Pass (Map Phases + Typed Remix)
- Refactored remix logic from boolean flags to profile-based loops (`overdrive`, `burst`, `elite`, `bossIntro`, `bossDown`, `arrangement`).
- Implemented per-profile weapon pattern branching so each weapon now changes differently per remix trigger.
- Added map-driven phase structure (`mapId`, `phaseIndex`, `phaseState`, `phaseTime`, `activeBossId`) with boss-gated progression.
- Implemented `neonCircuit` map definition with 3 combat phases, per-phase spawn pacing, and separate combat/boss loop-stage banks.
- Added loop-stage intensity labels and phase transition thresholds; main loop now escalates as phase spawn pressure rises.
- Replaced old `bossTimer` spawn loop with phase-based boss encounters and post-boss phase advancement.
- Reduced early-game spawn pressure significantly and shifted escalation to phase-authored pacing.
- `spawnEnemy` now returns the spawned enemy, enabling reliable `activeBossId` tracking.
- Expanded HUD to show map/phase status, boss ETA/state, and current loop stage label.
- Expanded `render_game_to_text()` output with map phase state, loop stage metadata, and remix-profile visibility.

## Documentation Sync (Phase + Loop Differences)
- Rewrote `GAME_MECHANICS.md` to include:
  - map/phase structure and timings,
  - combat and boss loop-stage beat tables,
  - typed remix profile definitions,
  - per-weapon remix behavior summaries,
  - updated system/data-shape sections.

## Validation Notes (This Pass)
- `node --check .\game.js` passes after refactor.
- Browser validation on `http://127.0.0.1:4173` confirms:
  - phase progression transitions from combat to boss,
  - boss defeat advances to next phase,
  - loop stage label/intensity updates with phase pressure,
  - remix loops now carry profiles in runtime state,
  - note payloads include `remixProfile` in text state output.

## Next Suggestions
- Add at least one additional map definition to prove map-swapping behavior end-to-end.
- Tighten per-profile note de-duplication and lane density balancing for 4-weapon late-game clarity.
- Add deterministic test actions for full phase cycle (Phase I boss -> Phase II) to lock regression coverage.

## Gameplay UX Pass (Double Tap + Lane Positioning)
- Replaced `mash` notes with a new `doubleTap` note type.
- Double Tap implementation:
  - First tap arms the note and pins it at the hit ring.
  - The second tap must occur before the next-note collision deadline.
  - Successful completion fires a 2x powered attack.
  - Missing the completion window resolves as a failed note (`MISS 2TAP`).
- Added runtime support for armed Double Tap tracking, deadline updates, and deterministic failure handling.
- Updated pattern generation so previous mash placements now author Double Tap events.
- Moved the note lane to the lower playfield for better combat + rhythm readability balance.
- Added title-screen note preview legend that visually shows all note types before run start.
- Updated text-state output to expose active Double Tap armed notes and per-note `secondTapIn` timing.

## Validation Notes (Double Tap Pass)
- `node --check .\game.js` passes.
- Manual browser checks confirm:
  - title note preview strip is visible,
  - lane is lower (closer to action but not bottom edge),
  - Double Tap arms on first press and resolves on second press,
  - Double Tap failure triggers when deadline passes.
- Artifacts captured:
  - `output/title-note-legend.png`
  - `output/lane-lower-position.png`

## Working Agreement
- User preference: after every meaningful code/gameplay change, update documentation in the same pass.
