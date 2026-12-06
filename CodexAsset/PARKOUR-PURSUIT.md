# Rooftops, traversal and pursuit prototype

Later pursuit tuning supersedes the fixed lead cap, and unprepared rooftop drops now tumble with a speed penalty. See REFERENCE-PURSUIT-PASS.md for current behavior and reference-inspired art.

2026-11-19. Existing default character sheet, its original run/action timing and all original/reference art are preserved. New generated assets are sibling files:

- `pursuer-drone-v1.png`: original ivory/graphite three-lobed pursuit drone with amber iris, teal vents and paired rear thrusters. Built-in imagegen used DRONEREFERENCE!!.jpg only as broad hover-surveillance inspiration. The reference itself is never loaded at runtime.
- `traversal-actions-v1.png`: six columns by three rows for wall jump, ledge grab and climb, referenced to the existing edited purple/teal character. Default pixel route gets dedicated six-frame clips; wall-contact holds a subset. Other art comparison routes use existing jump/recover placeholders rather than switching character identity.

These are temporary generated sprites. Hand/ledge and foot/wall contacts are approximate; proportions/outfit can vary across frames. Run/jump/slide source artwork was not regenerated. No claim of production-quality animation or real-device performance.

## Controls and course

Jump near a raised ledge to catch and automatically climb. Higher approaches mantle directly rather than dropping into a low hang. Taller 285-unit walls exceed normal jump + hand reach: jump toward the face, then press jump again in the 0.4-second contact window to kick upward, catch the edge and climb. Same Space/Up, swipe-up or jump button; no extra button. Down in air retains gradual drop into full slide; slide lockout is unchanged. Missing a wall costs momentum but allows retry.

Normal route enables height and chase. The three existing opening obstacles remain; first 108-unit roof begins at x=3400, first tall wall at x=5500, and a later 74-unit roof adds variation. Authored profiles repeat every6200 world units. Floors and obstacles have absolute world heights; off-roof falls use gravity. Obstacle spawns avoid approaches and roof edges. Simulation lives in runner.js / traversal.js, rendering in rooftops.js / game.js.

Vertical camera smoothing follows surfaces/traversal without following ordinary jump bob. Background camera movement is 18% of foreground movement and its scale stays fixed. Roof lips and wall-chevron pads use teal plus shapes; crates, utility units and overhead clearance gates have grounded metal bodies, highlights, vents, feet, rivets and warning patterns. No collision-size changes are hidden by art.

## Pursuit

Lead starts at340 world units, is bounded at460, and capture happens at30. Ordinary clean running gains distance; clean obstacles add12 and completed climbs add32. Box rolls and wall misses lose lead. Drone travel slows during required vertical maneuvers, modelling its detour around the roof, so mandatory climbs don't guarantee capture. It is an endless pursuit rather than a final escape/campaign win condition. The displayed lead uses the existing distance conversion of12 world units/meter. The drone's visible position is clamped to the trailing edge of the viewport when far away; physical capture uses simulated distance, not that clamped sprite position. Warning UI changes below135. Pause freezes both traversal and pursuit.

## Routes and verification

- `/`: full run with roofs and pursuit.
- `/?training=ledge`: clear approach to the first raised roof, no ordinary obstacles, real chase remains.
- `/?training=wall`: clear approach to the first tall wall, real chase remains.
- `/?practice=1`: prior obstacle-free flat animation preview, no pursuit.
- `/?classic=1`: prior flat obstacle course, no pursuit.

`npm.cmd run check`: 41 tests cover old actions, terrain/mantle/climb/wall input/timeout, spam rejection, falls from roofs, elevated collisions, actual drone capture and two simulated minutes of the combined authored course + obstacles. Browser tests use existing Chrome/CDP harness (no Playwright installed): tests/traversal-browser.mjs drives actual jump input, checks dedicated animations, elevated landings, pause, capture/results, desktop/mobile and loaded assets; normal runner regression retains mobile air drop/spam/recovery. Run browser suites sequentially to avoid focus auto-pause. Asset loading uses Pixi workers, so new asset assertions inspect Assets.cache rather than main-page resource timing alone.

Screenshots: preview-ledge-grab.png, preview-ledge-climb.png, preview-raised-roof.png, preview-wall-contact.png, preview-wall-kick.png, preview-wall-climb.png and preview-rooftops-mobile.png. Source reference images remain excluded from game loading.

Next: user playtest wall timing, camera, obstacle readability and chase pressure. Replace temporary traversal art with a consistent authored animation set later; verify Android device performance before release claims.
