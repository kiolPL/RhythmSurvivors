# Rhythm Survivors Mechanics Bible

## Purpose
This document is the current source of truth for the playable prototype. It is focused on what is implemented right now, plus near-term plans.

## Current Playable Snapshot
- Genre blend: survivors combat + rhythm lane execution.
- Run shape: single map, 20-minute run target.
- Weapon cap: 4 active weapons.
- Relic cap: 4 passive relic slots, duplicates rank up instead of duplicating.
- Rhythm lane: one horizontal lane from right to center hit ring.
- Main progression pillars: weapon unlocks/upgrades, relic ranks, arrangement tiers, remix triggers, phase escalation.

## Controls
- `WASD` / `Arrow Keys`: move.
- `Space` press: hit `tap`, `accent`, `holdStart`, and `doubleTap` notes.
- `Space` release: resolve `release` notes.
- `Mouse`: aim directional weapons.
- `Mouse Click`: start run and pick level-up cards.
- `1`, `2`, `3`: pick level-up cards.
- `F`: toggle fullscreen.

## Core Gameplay Rules
- Misses still fire attacks at severe reduction (`25%` base damage, smaller area, weaker knockback).
- Good hits fire baseline attacks.
- Perfect hits boost attacks (`150%` damage, larger area, stronger impact).
- Lane readability is prioritized over raw note count.
- Simultaneous press-note density is capped for authored readability.
- Directional weapons switch the cursor to `crosshair` and show an in-world reticle.

## Lane and Special Notes
### Note types
- `tap`: standard trigger.
- `accent`: stronger musical/combat punctuation hit.
- `holdStart`: starts sustain behavior.
- `release`: timing finisher for holds.
- `doubleTap`: two-step note that must be tapped once to arm, then tapped again before the next note reaches the hit ring.

### Special note behavior
- Holds create sustain pulses while active.
- Releasing with good timing gives a stronger hold finisher.
- Double Tap notes lock onto the hit ring after the first tap and fail if not completed before the next-note collision window.
- Completing Double Tap notes triggers a 2x powered attack for that weapon hit.
- Special notes are authored into patterns, not random overlays.

### Lane placement and onboarding
- The lane is positioned in the lower playfield (not flush with the bottom) to stay close to combat focus while preserving arena readability.
- The title screen includes a live note-shape preview strip for Tap, Accent, Hold, Release, and Double Tap notes.

## Weapons
| Weapon | Aim | Combat Role | Rhythm Role |
| --- | --- | --- | --- |
| Kick Cannon | Auto | Reliable crowd clear projectile | Anchor pulses and accent fills |
| Snare Shards | Auto | Spread burst shots | Offbeat hits, burst fills, and double-tap accents |
| Lead Lance | Directional (mouse) | Piercing line attack | Expressive accents and hold/release phrases |
| Bass Bomb | Directional (mouse) | Slow heavy splash attack | Late-beat weight, hold/double-tap impact moments |

## Relics (Items)
| Relic | Type | Effect Focus |
| --- | --- | --- |
| Neon Metronome | Rhythm | Wider perfect windows |
| Echo Bloom | Rhythm | Perfect-hit shockwaves |
| Combo Capacitor | Rhythm | Overdrive windows from combo pulses |
| Beat Refund | Rhythm | Perfects store miss refunds |
| Runner's Chorus | Combat | Move speed |
| Iron Chorus | Combat | Max health + healing |
| Magnet Tape | Combat | Pickup radius |
| Harmonic Core | Combat | Flat damage + area |

## Map and Phase Structure
The game is now map-authored. Each map defines:
- 3 combat phases,
- per-phase spawn pacing,
- per-phase combat loop stage and boss loop stage,
- boss transition timing,
- loop-stage pattern banks for combat and boss states.

### Implemented map: `neonCircuit`
| Phase | Duration | Spawn Base | Spawn Ramp | Boss Add Rate | Elite Interval | Combat Stage | Boss Stage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Phase I | 80s | 0.62 | 0.50 | 0.24 | 42s | 0 | 1 |
| Phase II | 95s | 1.15 | 0.66 | 0.33 | 31s | 1 | 2 |
| Phase III | 115s | 1.92 | 0.78 | 0.44 | 24s | 2 | 3 |

### Phase flow
1. Combat phase runs for its authored duration.
2. Boss phase begins, swaps to boss loop bank, and spawns a phase boss.
3. Defeating that boss advances to the next phase.
4. After Phase III boss, run enters endless encore pacing.

## Main Loop Stage Reference
### Combat loop stages (`neonCircuit`)
| Stage | Label | Kick beats | Hat beats | Root |
| --- | --- | --- | --- | --- |
| 0 | Sparse Drift | `0, 8` | `4, 12` | `146.83` |
| 1 | Push Groove | `0, 6, 8, 14` | `2, 4, 10, 12` | `155.56` |
| 2 | Pressure Drive | `0, 4, 8, 12, 15` | `1, 3, 5, 9, 11, 13` | `164.81` |
| 3 | Overload Grid | `0, 3, 6, 8, 11, 14` | `1, 2, 4, 5, 7, 9, 10, 12, 13, 15` | `174.61` |

### Boss loop stages (`neonCircuit`)
| Stage | Label | Kick beats | Hat beats | Root |
| --- | --- | --- | --- | --- |
| 0 | Boss Entry | `0, 4, 8, 12` | `2, 6, 10, 14` | `155.56` |
| 1 | Boss Duel | `0, 3, 6, 8, 11, 14` | `1, 2, 4, 5, 7, 9, 10, 12, 13, 15` | `164.81` |
| 2 | Boss Fury | `0, 2, 4, 6, 8, 10, 12, 14` | `1, 3, 5, 7, 9, 11, 13, 15` | `174.61` |
| 3 | Boss Finale | `0, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15` | `1, 4, 7, 10, 13` | `196.0` |

## Remix Trigger Profiles
Remix loops are profile-based, not a single boolean state. Implemented profiles:
- `overdrive`: triggered by combo overdrive pulse windows.
- `burst`: triggered by strong special-note moments, including clean double-tap conversions.
- `elite`: chance trigger from elite kills.
- `bossIntro`: boss encounter starts.
- `bossDown`: boss defeat transition.
- `arrangement`: arrangement-level growth reward.

## Weapon Pattern Differences by Remix
Each weapon has profile-specific pattern changes, so remix type matters.

### Kick Cannon
- `overdrive`: adds extra accent pressure (mid-late accents).
- `burst`: adds late-loop finisher accent.
- `elite`: adds a center accent stab.
- `bossIntro`: adds lead-in taps and pre-drop accents.
- `bossDown`: adds a victory accent at phrase end.
- `arrangement`: adds a non-remix growth tap for density.

### Snare Shards
- `overdrive`: extra offbeat taps and accent support.
- `burst`: heavier end-fill plus optional double-tap pressure in higher levels.
- `elite`: center support tap.
- `bossIntro`: pre-boss fill accents.
- `bossDown`: celebratory double-tap punctuation.
- `arrangement`: subtle extra connective tap.

### Lead Lance
- `overdrive`: additional hold-driven phrase branch.
- `burst`: accent chain toward loop tail.
- `elite`: center accent punctuation.
- `bossIntro`: extra hold section before boss pressure peak.
- `bossDown`: end-of-phrase victory accent.
- `arrangement`: subtle extra connective tap.

### Bass Bomb
- `overdrive`: extra heavy accent + optional double-tap punctuation.
- `burst`: late hold branch to emphasize finisher weight.
- `elite`: center heavy accent.
- `bossIntro`: pre-drop heavy accent.
- `bossDown`: phrase-tail impact accent.
- `arrangement`: optional extra support tap at higher level.

## System Structure
### Runtime systems
- Input system: movement, lane input (press/release), menu choice input, mouse tracking.
- Rhythm generation: per-weapon event generation from level + remix profile + loop index.
- Special note runtime: hold sustain state and double-tap arm/resolve state.
- Combat runtime: projectiles, beams, pulses, enemy AI, collisions, knockback, damage.
- Spawn director: phase-authored spawn pacing and elite cadence.
- Phase director: combat timer, boss transition, post-boss phase advancement.
- Audio scheduler: one BPM clock, map-stage base loop banks, weapon stems from note events.

### Debug/automation hooks
- `window.render_game_to_text()`
- `window.advanceTime(ms)`

## Data Shape Notes (Current)
```js
NoteEvent = {
  id,
  weaponId,
  type,          // tap | accent | holdStart | release | doubleTap
  input,         // press | release
  beat,
  length,
  hitTime,
  spawnTime,
  sourceLoop,
  remixProfile,  // null | overdrive | burst | elite | bossIntro | bossDown | arrangement
}
```

```js
PhaseState = {
  mapId,
  phaseIndex,
  phaseState,      // combat | boss
  phaseTime,
  activeBossId,
  finalPhaseCleared,
}
```

```js
MapDefinition = {
  phases: [{ duration, spawnBase, spawnRamp, bossAddRate, eliteInterval, combatLoopStage, bossLoopStage }],
  loopStages: { combat: [...], boss: [...] },
}
```

## Future Plans
### Short-term
- Add additional map definitions with unique loop banks and phase pacing.
- Add stronger on-lane telegraphing for hold release windows.
- Improve reward weighting so new weapons and relic progression feel smoother in mid-run.

### Mid-term
- Add map-specific boss archetype behavior variation.
- Add pattern branch choices per weapon upgrade path.
- Add more remix profiles tied to rare events.

### Long-term
- Expand to multiple songs per map.
- Add optional run mutators that alter lane density and spawn director behavior.
- Add richer map identity via enemy roster swaps and visual theming.


