# Pursuit, landing recovery and reference-inspired atmosphere

2026-11-19. Original six-frame character animation remains the default. No extra-frame trial was revived.

## Reference inspection and new art

Inspected REFERENCEATMOSPHERE.jpg, PLATFORMREFERENCE.jpg and four decoded frames of the16-frame backgroundvibe.gif. tools/inspect-vibe.mjs decodes GIF frames with browser ImageDecoder for inspection; contact sheet lives in ignored .browser-test. References are never used as game textures.

Applied broad cues only: wet blue-gray brick, warm amber interior windows, restrained magenta neon, mist and rain staining, exposed steel catwalks with cross bracing and hanging cables. Built-in imagegen created the original wet-catwalk-facade-v1.png; prompt in reference-pursuit-prompt.json. No copied diner branding, characters or reference architecture. JSON texture frame excludes the generated image's empty outer margins without changing the source PNG. src/catwalk-facade.js instances this texture in a bounded pool with world-anchored steel/cable overlays; src/reference-atmosphere.js draws subtle blue mist and colored light pools behind the playable plane. Collider dimensions and roof profiles are unchanged.

## Earned lead and progressive catch-up

src/pursuit.js owns pursuit progress. Lead starts340 units, capture still at30, and the old460 cap is removed. Clean running and clears keep building distance. Vault rewards40, ordinary clears12, completed climbs32. Clean clears, mistakes, best lead and pending catch-up pressure are tracked per run.

Failures never reset the lead or teleport the drone onto the player. A box roll, missed wall or rough roof landing records one mistake and queues34+9*min(mistake count,8) units of pressure. This is paid at36 units/second, with only48% of the physical speed deficit closing the gap during slow movement. A long clean run therefore gives more room for later mistakes; repeated failures eventually exhaust the lead. Required traversal still slows the drone's own route. This is a tuned runner pressure model, not a separate rigid-body drone simulation.

The fleet moves farther toward/off the trailing edge as earned lead grows, returning smoothly when it closes. Three smaller escorts reuse the hunter texture at26/24/23 world-unit heights with distinct tints/formations. An opening1.6s scan draws a cone and a sweeping scan line while the player can continue moving; scan time and escort motion freeze on pause. No new startup input lock.

## Unprepared roof drop

Walking off a roof without an active/recent edge slide arms an unprepared drop. Dedicated roofFall playback reuses existing falling poses during gravity-driven descent. On landing, roughLanding combines existing impact, roll and get-up poses for0.9s, with forward pace recovering from roughly42% to100%. Inputs cannot refresh/cancel the tumble; it records pursuit pressure and resets combo, then returns to running. Fatal tall-block/head impacts remain fatal and separate.

Sliding off the same edge still produces the existing0.44s full-speed flow roll. A deliberate jump off a roof avoids the unprepared-drop penalty. Ordinary midair Down behavior remains a full slide on landing unless the original departure was an unprepared walk-off. Physics remains renderer-independent in runner.js/traversal.js/pursuit.js.

## Placement corrections

src/balcony-layout.js defines measured panorama-space balcony floors and widths. NPCs now stand at fixed sole positions rather than bobbing their feet. Balcony decks/supports and foreground rails share the same mirrored/parallax transform; no separate positioning approximation. Spectators still face the runner; smoke and watering effects remain. Runtime snapshot exposes visible soleY/floorY for QA across scroll/viewport sizes.

Both hover-vans now face left, matching their leftward camera-relative motion. Independent traffic movement was not reintroduced. Existing static background vehicles/ads remain parallax-only.

## Verification and limits

56 Node tests pass, including unbounded earned lead, deferred/progressive failure pressure, veteran-vs-new-run recovery room, rough fall/tumble/pace recovery, prepared slide/jump protection, mirrored balcony coordinates and scan timing. Combined course bots now prepare slides at roof exits, representing the newly rewarded action. Full two-minute course simulation remains viable.

tests/pursuit-scene-browser.mjs verifies opening scan+3 escorts, paused scan, clean vault then failed vault with progressive closure, roofFall/roughLanding/run transitions and pace recovery, slide protection, NPC soles on decks, van orientation, new texture loading and desktop/mobile. Existing runner and polish browser regressions also pass. Browser suites run sequentially via Chrome/CDP; source references are not requested by the game.

Limitations: fall/tumble art is composed from temporary existing poses, so exact anatomy/contact can still need authored replacements. Civilian bodies use static poses plus effects/transforms; balcony decks are composited onto the painted city. Escorts are visual followers rather than independent combat AI. Facade texture repeats and prototype image sizes need later asset packing/real-device Android profiling. No production-ready animation or Android performance claim.

Preview `/`; `/?training=drop` demonstrates an unprepared fall if left alone, or a flow landing if Down is pressed before the edge. `/?training=vault` shows the opening scan/fleet, successful vault lead gain, and missed-box catch-up. Existing weather, trails and hand-vault improvements remain enabled.
