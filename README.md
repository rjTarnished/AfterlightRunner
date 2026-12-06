# Afterlight

## Rooftop pursuit prototype

The main game at `/` now includes elevated roofs, automatic ledge grabs/climbs, wall kicks and a chasing drone. Jump toward a ledge; at tall walls, press Jump again during contact (Space/Up or another upward swipe). Clean moves protect your lead; slow rolls and wall misses let the drone close in. New wall/climb art is temporary; the existing character run art is preserved.

Quick tests: `/?training=ledge`, `/?training=wall`, `/?training=drop` (leave alone for a rough fall/tumble, or slide for a fast flow roll), and `/?training=vault` (opening scan, then hop/one-hand vault). Clean movement builds uncapped pursuit distance; mistakes close it progressively. Three smaller escorts accompany the red-eye pursuer. Balcony NPC floors/rails and hover-van facing were corrected. New original wet-brick frontage, steel catwalk bracing and mist take inspiration from the supplied references without using their images in the game. Occasional rain, purple trails and vault rewards remain enabled.

The extra-frame experiment was rejected and removed; previous trial links now use the original animation. `/?practice=1` remains flat and obstacle-free; add `weather=rain` for an effects preview. `/?classic=1` restores the old flat obstacle course without pursuit. See [current pursuit/reference notes](CodexAsset/REFERENCE-PURSUIT-PASS.md), [city/flow notes](CodexAsset/CITY-FLOW.md) and [traversal notes](CodexAsset/PARKOUR-PURSUIT.md). `npm.cmd run check` runs 56 tests. Browser suites require the local server and Chrome debugging; run them sequentially.

## Sprite test game

Open http://localhost:3000/sprite-test.html after starting the server to try the supplied character sheet. This is a separate test; the first prototype is still at `/`.

To compare with unedited artwork, open http://localhost:3000/sprite-test.html?source=original or use the source switch above the game. Original mode loads the four supplied PNGs directly and displays their complete frame cells, retaining the original offsets, purple pixels, watermarks, and the hop-over box. It does not trim, reconstruct, recolor, or rewrite the image files. Both modes use the same game physics and playback controls; artwork is scaled for display. Run the optional browser check with `node tests/browser-smoke.mjs --original` to check this mode.

The test uses four cleaned 6 × 6 animation sheets for run, jump, hop, and hop-over, declared in `Assets/Sprites/animations.json`. The source's gray box was removed from the hop-over copy. Originals remain untouched. These edited test assets have some edge artifacts; see `Assets/Sprites/clean-animation-notes.md` for provenance and prompts.

Tap the canvas or press H for a quick hop. Swipe up or press Space / Up for a high jump. Swipe right or press V / Right to hop over. Three touch buttons offer the same moves. Low green crates can be hopped; tall orange crates need more height. Escape / P pauses. Animation previews have speed, freeze, frame stepping, and scrubbing controls. Selecting a preview exits the current run. Gameplay synchronizes the action frames with airtime, then returns to the run cycle. Transparent cell padding is trimmed at runtime and feet are aligned between poses.

`npm.cmd run check` includes trajectory / clearance tests and sprite-grid checks. Optional `node tests/browser-smoke.mjs` connects to an already-running local Chrome with remote debugging on port 9222, tests all previews, action transitions, pause, obstacle clearance, and a mobile swipe. It saves ignored QA screenshots in the project root.

For final production animations, use transparent PNG frames or a spritesheet with identical cell sizes, consistent foot position, padding between frames, and no overlapping neighboring poses. Include frame order and FPS for each action (run, idle, jump, fall, land, slide). A TexturePacker-compatible atlas JSON is also supported by PixiJS and handles irregular frame sizes.

An original mobile-first rooftop parkour runner built with PixiJS 8, with temporary generated sprites/backgrounds and procedural course geometry. No external service is needed at runtime.

## Run

Use Node.js 22 or newer. From this folder:

```sh
npm.cmd install
npm.cmd run dev
```

Open http://localhost:3000. On a phone connected to the same Wi-Fi, open `http://<your-computer-LAN-IP>:3000`. Windows Firewall may need to allow Node on your private network. Find your computer's LAN IPv4 address with `ipconfig`.

On shells without PowerShell's script restriction, `npm` also works.

## Play

The runner moves automatically. Swipe up to jump gaps and obstacles. Swipe down to duck under striped barriers or fast-land in the air. Swipe right to vault. Desktop: Space / Up / W to jump, Down / S to slide, Escape / P to pause. The game pauses when the tab loses focus. Best distance is saved on the device. Sound is optional and starts off.

The course is endless with randomized roof lengths, gaps, and three obstacle types. Speed rises gradually to a fixed cap. Supports portrait and landscape orientations, safe areas, touch input, and keyboard controls.

## Development

`npm.cmd run check` checks JavaScript syntax and core collision / course-generation invariants. The local Node server serves the installed PixiJS ES module directly; there is no bundler or build step. For production, package the application with a bundler or serve these files alongside the installed PixiJS distribution. The included server is for local development.

## Integrated runner prototype (2026-11-17)

The main route now uses the supplied cleaned character sprites with jump, slide, and contextual vault. It runs on a continuous rooftop track with a predictable teaching sequence followed by obstacle patterns. Slide currently uses a temporary drawn pose. Press Space/Up to jump, Down to slide (or fast-land in air), Right/V to vault a nearby low crate, P to pause, R to restart. On touch screens swipe up to jump, down to slide, or right to vault.

Run `npm.cmd run check` for the mechanics tests. With a local server on 3000 and Chrome remote debugging on 9222, run `node tests/runner-browser.mjs` for the integrated game browser check. Project context and outstanding work are recorded in `PROJECT_STATE.md`.

## Ludo 3D run preview

The default character now uses a transparent sprite atlas rendered from `Assets/Sprites/3D/model-animated.glb`. Open `http://localhost:3000/?practice=1` for an obstacle-free run preview, or `?character=original` for the previous character. The source clip is `run_start`; its settled portion is extracted and endpoint-corrected for looping. Jump/vault currently hold a running pose; slide is a temporary drawn pose.

To regenerate, open headless Chrome with remote debugging on port 9224, start the development server, then run `npm.cmd run bake:run`. Set `CHROME_DEBUG_PORT` to use another port. The baker uses Three.js only during asset preparation; the playable game loads PNG sprites through PixiJS.

The default model now also plays jump, landing, slide and recovery clips from the original Ludo export. Use `npm.cmd run bake:actions` to regenerate the action atlases after baking the run atlas. Known source mesh deformation remains visible. Vault reuses jump poses until a dedicated clip is provided. Practice mode supports jump and slide without obstacles.

Down in the air now accelerates into a drop and automatically starts a full slide on touchdown. Repeated slide inputs are ignored during the drop, the 0.78-second slide, and its 0.24-second recovery. Jump can interrupt a grounded slide.

## Codex cyberpunk art comparison

Open http://localhost:3000/ for the illustrated courier and city, or http://localhost:3000/?art=pixel for the pixel-art version. The header also switches to the previous model assets with `?art=model`. Add `&practice=1` for obstacle-free action testing. New artwork, generation prompts and screenshots are saved in `CodexAsset/`.

Missing a low box now causes a slow roll-over with lost momentum/clean combo instead of instant loss. Missing an overhead slide causes a head-impact fall before game over. The ground shadow follows the actual current character silhouette. Run `node tests/cyberpunk-browser.mjs` with the local server and Chrome debugging on 9224 to verify both art variants and reactions.

The pixel version is now the default. It uses a 16-pose run cycle, 8-pose actions, registered head/torso anchors, and stride-synchronized footsteps. The city includes moving sky traffic, drones, holographic screens and pulsing lights. See CodexAsset/ANIMATION-POLISH.md for new art prompts and limitations. Run node tests/polish-browser.mjs for the new visual/pause checks; node tools/measure-runner.mjs <label> records a local frame-time/cadence sample.

Animation update: the denser generated animation was rejected in playtesting. Default playback has been restored to the original pixel sheet. The city additions remain; the experimental v2 motion is available only with `?art=pixel&motion=experimental`.

## Reference-inspired scenery

Background props now use three original generated pixel-art images: scenery-car-v1.png, scenery-drone-v1.png and scenery-ad-tower-v1.png. The old procedural moving objects and animated rain overlay are removed. New props move only with camera parallax. User-supplied reference screenshots are not loaded in the game. See CodexAsset/REFERENCE-SCENERY.md for prompts and asset notes.

## Current district scene (November 19)

The default pixel game now uses a new original skyline and transparent apartment layer at separate parallax depths, with balcony residents, smoke, watering, weather and original holo props. Thin open steel walkways replace the broad opaque floor; physics and the original six-frame character remain unchanged. Use `?legacyCity=1` to compare the previous city. See [district asset notes](CodexAsset/DISTRICT-V2.md) and PROJECT_STATE.md for current behavior; earlier animation/scenery paragraphs describe superseded experiments. `npm.cmd run check` currently passes57 tests. Browser pursuit, traversal, city/flow and polish suites passed on desktop and portrait viewports.

Latest update: detailed steel decks, one occupied balcony per building strip, building-occluded holo props, slow one-handed wall-climb fallback, and first-use swipe instructions. Two original districts now crossfade every2km; periodic rain continues across both. Normal pixel runs include rooftop sniper encounters: **swipe down / Down / S during the timing window** for a forward roll; missing it causes a shot-and-tumble defeat. Original six-frame core animation is preserved. [Asset paths, prompts and implementation notes](CodexAsset/ENCOUNTERS-V3.md). Previews: `?training=sniper`, `?training=slowclimb`, `?training=env2`. `npm.cmd run check` passes65 tests; `node tests/encounters-browser.mjs` checks the new sequences with Chrome debugging on9224.

Sniper readability update:1.2s lock-on warning +1.4s dodge window, prominent instruction/countdown panel, brighter aiming cues, and cyberpunk armor/visor/tech rifle. Player and drone slow together during aiming so the warning gives time to react without an unfair pursuit penalty.

Surface-contact update: ledge grips and box hand/body support now align to the actual surfaces; shot defeats collapse forward without inserted dodge-roll poses. The supplied SNIPER.png is preserved and integrated through level/downward side-view edits. [Contact details, edited asset paths and prompts](CodexAsset/CONTACT-POLISH.md). Current checks:68 tests; `node tests/action-contact-browser.mjs` covers the new contact/defeat/asset behavior.

Latest (November20): districts now change every **1km** through an authored automatic leap ? shield face ? break glass ? land/run inside ? exit outdoors sequence. Missed ledge slides use a new forward descent and braced landing/get-up animation, without the backward fall/instant roll. Preview `?training=glass` or `?training=drop`. [Assets, prompt and transition details](CodexAsset/GLASS-CROSSING.md). Current verification:71 tests plus glass/landing and encounter browser checks.

Indoor clarification: the glass crossing now enters a **full indoor district** that fills the whole view and lasts until the next1km boundary. Outdoor scenery, traffic, balcony residents, rain and rooftop snipers are hidden indoors; normal movement, obstacles and the pursuing drone continue. Preview `?training=indoor`. Current checks:72 tests plus persistent indoor desktop/mobile browser coverage.

Reference redo: the full indoor district now uses original layered industrial-lab artwork inspired by the new references. Platforms mix chunky roof blocks, reinforced decks and bridges, with short physical jump gaps and far-edge grabs in normal pixel runs. Preview `?training=indoor` or `?training=platforms`. [Asset paths, prompts, mechanics and checks](CodexAsset/LAB-PLATFORM-V2.md). Current verification:76 tests plus lab/platform, glass transition and contact browser coverage.

Entry/motion polish: full-height glazing shows the next district before impact, with a stronger pause-safe glass shake and layered impact sound. Slow mantles/step-ups and shot collapse use the previous action artwork after the generated restyles were rejected; comparison copies are opt-in at `?actionArt=pixel-trial`. Core run/jump/slide remains unchanged. Indoor fixtures share a supported rear floor and varied service/door/vent/storage bays instead of a mirrored prop strip. Snipers give a 1s warning and .9s dodge window, then hop behind the rooftop after either outcome. [Current implementation and asset notes](CodexAsset/SCENE-POLISH-V3.md). Previews: `?training=glass`, `?training=indoor`, `?training=slowclimb`, `?training=sniper`.

Current verification: `npm.cmd run check` passes82 tests, with desktop/portrait browser coverage for glass, movement contact, indoor layout, platforms and sniper timing/retreat.

Platform enemies: normal pixel runs now include baton officers using a standing armored sprite with a matching cyan baton and dedicated guard, swing and knockdown poses. Slide into their legs during the wind-up to knock them down for +120 points and keep your pace; a missed swing ends the run. Spawns avoid obstacles, gaps, climbs, glass crossings and active sniper encounters. No new platform shooters. Quick preview: `?training=officer`. Character defaults remain the pre-consistency artwork. Current verification:89 automated tests plus officer desktop/portrait browser checks.

Officer animation update: `baton-officer-actions-v1.png` supplies18 poses, replacing the kneeling crop and rigid rotation. `?training=officer` previews the encounter. Current checks:91 automated tests plus desktop/portrait officer input, animation and contact checks.

Perfect officer counter: wait for the green THROW NOW cue and press V/Right or swipe right within the .25s window for a paired over-the-shoulder flip (+250 points). The usual slide still sweeps the officer; early counter attempts can fall back to slide. Quick preview: `?training=officer`. A successful throw briefly holds pursuit pressure and returns automatically to running. Current checks:96 automated tests and desktop/portrait QTE browser coverage.

Counter animation now uses `shoulder-throw-pair-v2.png`: visible shoulder load, inverted rotation and back landing, with the .25s input window retained. Preview `?training=officer`;96 automated checks and desktop/portrait counter checks pass.

Video-guided climb trial: `?training=climbref` previews the new10-pose wall brace/pull/press/leg-over sequence inspired by the supplied video. `?climb=reference` enables it in a full run; `?training=slowclimb` keeps the old comparison. The default character/climb stays unchanged pending review. Verification:99 automated checks plus desktop/portrait reference-climb browser coverage.

Character pixel finish: default pixel gameplay now applies one pixel grid,32-color palette and hard contour to every heroine action, including throws, climbs and failed rolls. All source sheets and movement remain unchanged. Compare prior rendering with `?pixelFinish=off`; the reference climb trial can combine `?training=climbref&pixelFinish=off`. Before/after pose inspection: `.browser-test/pixel-finish-preview.html`. Verification includes99 checks plus GPU pixel/color/alpha and desktop/portrait contact/counter browser coverage. Shape/anatomy differences in source poses still require art cleanup.

Action-size correction: shoulder throws, missed-ledge falls/recovery and climbs now use fixed sheet-level display calibrations against the original run. Original core frames stay at their approved size; source assets and mechanics are unchanged. Compare previous sizing with `?modelScale=source`. Camera viewport scale is unchanged. Current verification:101 tests plus desktop/portrait size/contact/pixel-render checks.

Coins and speed pickups are enabled in the main district game. Gold coins award10 points each; the cyan lightning pickup grants six seconds of OVERCLOCK (up to18% extra running speed, capped480). Recollecting refreshes the timer. Counts/effects reset each run. Use http://localhost:3000/?training=pickups for a clear test route with five coins and one boost.

The coin counter stays at the top right. Some trails now curve above standing reach and require a jump; boosts are spaced farther apart. Boosted ground movement uses a skating loop with shoe-contact sparks. Try http://localhost:3000/?training=coins for the boost/airborne-curve preview; add &boostArt=run to compare the previous run artwork. Skating source and generation prompt: CodexAsset/boost-skate-v1.png and boost-skate-v1.json.

Original sound effects are now integrated. Use SOUND ON in the game; the setting is remembered. Shots, metallic impacts, glass, footsteps, parkour actions, enemies and pickups have dedicated effects, with continuous drone/grind textures. Audition and download the 21 WAV files at http://localhost:3000/sound-test.html. Assets: CodexAsset/audio/. Rebuild them with npm.cmd run build:sounds. The coin uses the supplied coindsound.mp4; the other effects are synthesized without recordings or sample libraries.
