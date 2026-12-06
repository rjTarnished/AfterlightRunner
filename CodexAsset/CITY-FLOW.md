# City activity and flow pass

Current chase, rough-drop recovery, corrected balcony placement and reference-inspired frontage are described in REFERENCE-PURSUIT-PASS.md; the earlier descriptions below record this pass's original implementation.

**Extra-frame trial reverted:** user preferred the original animation. Runtime interleaving and menu comparison links were removed. Old fluid-trial URLs now load the original six-frame animations. Generated in-between artwork stays archived; the other city, drone, vault, trail and landing-roll improvements remain enabled. The trial descriptions below record the experiment, not current behavior.

2026-11-19. User clarified the landing-roll request means sliding off a rooftop edge onto a lower roof; no sloped ramps added. Sources and previously accepted artwork are preserved.

## New generated art

Built-in imagegen; final prompts in city-flow-prompts.json:
- pursuer-drone-v2.png, referenced to the original generated pursuit drone: darker armor, red eye slit and LEDs, swept fins, violet/teal thrusters. Runtime height52 world units instead of74 (about30% smaller). Close pursuit adds restrained red targeting brackets and a warning chirp when sound is enabled. Capture thresholds and chase speed remain unchanged.
- balcony-residents-v1.png: six adult resident sprites (two smokers, two plant-waterers, two spectators), referenced to existing city lighting/style. Instanced across four panorama repeats, with source-space balcony placement, rails/pots, breathing bob, drifting smoke, watering droplets and spectator facing toward the player. Animation is subtle effects/transform motion, not fully redrawn civilian cycles. Alignment with painted balcony geometry is approximate.
- hand-vault-v1.png: six one-hand speed-vault poses matching the original purple/teal character. Palm-based anchors in support frames; contact phase blends to a box-top plant. Source has minor edge/detail inconsistencies; not production-perfect anatomy. Other character/style comparisons retain jump fallback rather than changing identity.
- core-inbetweens-v1.png: 36 new proposed in-between poses, same6x6 row layout as the accepted character. Used ONLY in the optional fluid-trial version. The first generated trial had incorrect row semantics and was not installed. Original six keyframes remain every even frame, and six new poses are interleaved at odd frames for run/jump/slide/recover/roll/fall. One shared sheet-scale factor applies to new art, no per-frame anatomical normalization. Run doubles11 to22 poses/s, retaining the original cycle duration; other action durations remain simulation-owned. Landing and flow-roll use the corresponding trial frames. Hand-vault and wall/climb clips remain6 frames.

The extra poses are generated estimates, not verified anatomical interpolation. Differences in proportions, detail and stride progression may make the trial worse despite higher frame count. It stays opt-in, accessible from menu links or ?art=pixel&motion=fluid-trial. Default animation is unchanged. Compare both versions in motion before promoting any art.

## Mechanics

An active slide, or one that ended within0.12s of a roof drop, arms edgeSlide. It survives the fall and becomes a0.44s full-speed landing roll on touchdown. This is distinct from the0.95s collision stumble that loses momentum. Roll input cannot refresh or interrupt it; ordinary jumps/roof drops don't arm it, and normal midair Down still produces the original full slide. The landing roll uses the low collision height but does not protect against solid tall obstacles. Required run-out distances at roof ends were expanded to380 units, reducing ordinary obstacle density so a drop and roll can finish safely.

Vault input window expands0.34s to0.42s. Successful vaults alternate old hop and new hand vault; hand vault uses lower box-relative clearance. Both award60 extra points and40 pursuit-lead units on clear, versus12 lead for a normal clear. Forward pace is retained. Ordinary jumps can still clear boxes but do not earn this vault bonus. A second vault in ?training=vault demonstrates the hand variation.

Jump purple trails originate at approximate feet positions; slides emit a lower/broader trail. Short world-space histories persist0.25s, bounded to24 samples, behind the actor. Hand-vault support phases do not emit a misleading trail from the planted palm. This is an effect, not a collision change. Pause freezes trails, city activity and weather.

## Weather and environment

city-life.js attaches residents to the same mirrored/parallax panorama coordinates. weather.js uses its own seeded cosmetic RNG, never the course RNG. First dry phase16-28s; wet phases18-42s, later dry phases24-54s, with gradual fades. Up to130 low-opacity drops render behind the gameplay layer. Menu time also advances city/weather; paused and finished games freeze them. ?weather=rain / ?weather=clear force comparison weather.

rooftops.js now includes service panels, illuminated shutter windows, neon conduits, circuit plaques, and denser deck details. Crates use energy-cell indicators, tall utility units have purple/teal control accents, and overhead gates have illuminated security controllers. Hazard dimensions remain unchanged; bright playable lips and warning patterns retain priority over facade detail.

## Preview and QA

- `/`: default animation with all gameplay/city changes.
- `/?art=pixel&motion=fluid-trial`: optional extra-frame version.
- `/?training=drop`: clear roof edge for slide-to-roll testing.
- `/?training=vault`: two clear boxes to compare hop and hand vault.
- `/?practice=1&weather=rain`: obstacle-free trail/weather preview.

49 Node tests cover physics, pursuit, action selection, slide-drop roll/no spam, vault rewards/styles, rain reproducibility/pause, trail origins/pause, and a combined two-minute course simulation. With wider landing run-outs, the deterministic two-minute course has13 ordinary obstacles plus roof/wall transitions; coverage asserts distance and traversal as well as clears. New tests/city-flow-browser.mjs uses actual key input to test residents/rain, both trail types, paused cosmetic state, flow roll, hop+hand vault/rewards,12-frame trial run/jump, desktop/mobile, and menu-link visibility in portrait/landscape. Existing browser suites must run sequentially to avoid focus auto-pause.

Screenshots: preview-purple-jump-rain.png, preview-purple-slide.png, preview-flow-landing-roll.png, preview-hand-vault.png, preview-fluid-trial.png, preview-city-life-mobile.png and preview-city-menu-mobile.png. Full prompts and original images are preserved. New textures are prototype-sized, not an Android loading/memory optimization pass; real-device profiling and asset packing remain future work.
