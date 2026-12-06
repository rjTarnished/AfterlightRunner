# Codex asset generation

Generated with the built-in imagegen tool on 2026-11-18. All assets below are project-local. Original model assets are preserved.

- `character-illustrated.png`: transparent 36-pose 2D anime courier sheet.
- `background-illustrated.png`: painted cyberpunk city panorama.
- `character-pixel.png`: generated pixel-art adaptation of the character sheet.
- `background-pixel.png`: generated pixel-art adaptation of the background.

Frames are located by connected alpha silhouettes per column because generated pose rows are not perfectly uniform. Background tiles alternate original and mirrored orientation to avoid hard edge seams. The pixel variant uses nearest-neighbor texture sampling; UI and mechanics are shared.

These are prototype assets: some pose-to-pose details and proportions vary, and the run cycle may need hand cleanup for production.

## Final prompts

### Illustrated character

Use case: stylized-concept. Asset type: production 2D side-scrolling game character animation spritesheet. Create a beautiful clean cel-shaded anime-style ADULT female cyberpunk courier with two short swinging ponytails, dark violet hair with cyan tips, cropped dark navy technical jacket over a fully covered pale gray top, fitted charcoal trousers, teal running sneakers, one simple utility belt and two small compact hip pouches. Simple uncluttered design, modest practical athletic outfit, readable at small size. Strict SIDE PROFILE FACING RIGHT, flat 2D illustration, consistent character identity, clothing, proportions and scale across every frame, no 3D render. Output one square 1536x1536 transparent PNG with EXACTLY 6 equally spaced columns and 6 equally spaced rows = 36 distinct full-body poses. Each pose entirely contained in its equal square cell with padding, feet baseline at 90% cell height, no pose touching another cell. Row 1: six consecutive frames of a fluid complete running cycle, alternating legs and arms. Row 2: six jump poses takeoff, rising, tuck, apex, descending, landing. Row 3: six low feet-forward parkour ground slide poses, torso leaning back, compact low silhouette. Row 4: six recovery poses from crouch to running. Row 5: six forward somersault / shoulder roll poses: lean and hands forward, tuck, inverted tuck, rotate forward, crouch, stand, visibly sequential rotation. Row 6: six head-impact and falling poses: recoil, stumble, fall backward, falling low, ground contact, lying still. Maintain same body dimensions across rows; do NOT enlarge low poses. Transparent background (genuine alpha). No text, numbers, grid lines, shadow, ground, props, watermark or extra elements. Polished confident dark linework with restrained cyan and coral highlights, distinct limbs and clean silhouettes.

### Illustrated city

Use case: stylized-concept. Asset type: horizontally tileable background for a polished 2D side-scrolling cyberpunk parkour runner. Create an original atmospheric nocturnal vertical megacity, dense lived-in East Asian-inspired architecture, stacked apartments, service pipes, small balconies, air conditioners, hanging cables, glowing cyan and warm amber shop lights, occasional muted magenta neon, humid mist and rain-slick surfaces. Intimate melancholy neon-city atmosphere reminiscent of Stray and Nivalis, but original architecture and no recognizable characters or branding. Strict flat side elevation camera, level horizon, no receding street perspective or vanishing point. Wide panoramic 2048x1024 composition. Medium-distance buildings across the lower two thirds, distant hazy towers above; dark desaturated navy and petrol teal masses with carefully placed warm window lights. Readable silhouettes and rich restrained hand-painted anime game background, NOT photorealistic and NOT 3D. Keep the entire bottom 15% dark and quiet to sit behind a separately drawn gameplay platform. Keep the upper left relatively calm for UI. Left and right edges must tile seamlessly horizontally: matching building density, colors and shapes at edges, no border or vignette. No characters, cars, foreground obstacles, UI, letters, readable text, logos, watermarks, sun or moon. Full rectangular opaque background. Beautiful professional game art with low enough contrast that the player remains readable.

### Pixel character

Use case: style-transfer. Edit target: the provided transparent 6-column by 6-row anime cyberpunk courier spritesheet. Create the PIXEL ART version of this exact same spritesheet. Preserve every pose, character identity, dark violet twin ponytails with cyan tips, navy jacket, utility belt and two hip pouches, gray top, charcoal trousers and teal shoes. Preserve all 36 frames in the exact same row/column order and same image positions and same scale. Six rows respectively run, jump, slide, recover, somersault roll, fall. Change only rendering style: authentic carefully hand-crafted 1990s high-quality 2D pixel game sprites, crisp square pixel clusters, deliberate limited palette, dark outlines, no smooth antialiasing, no blur, no painterly texture, no noise. Readable approximately 64-pixel-tall character designs enlarged with nearest-neighbor to fit each source cell. Genuinely transparent alpha background; remove gray fringe specks around characters. Same six columns six rows, one pose per cell, retain separation. Do not add text, grid, labels, scenery or shadows. Every pose fully visible.

### Pixel city

Use case: style-transfer. Edit the provided cyberpunk panoramic city background into authentic high-quality 2D PIXEL ART. Preserve exact architecture, composition, warm amber windows, cyan and magenta accents, hanging cables, rooftops, rain, night atmosphere and quiet dark lower region. Render as a deliberate hand-crafted 1990s/modern indie pixel game background: crisp square pixel clusters, limited navy/petrol/cyan/amber palette, subtle deliberate dithering only in haze, no painterly noise or smooth blur. Approximately 640x320 logical pixel art scaled up nearest-neighbor to a wide 2:1 image. Flat side-view, no perspective change. Preserve seamless horizontal tiling intent with matching edge colors. No text, logos, characters, foreground obstacles or UI. Opaque full rectangular background. This must visually match a violet-haired twin-ponytail anime cyberpunk courier with teal accents.


## User edit trial

`character-illustratedEDIT.png` is a user-provided edit of the pixel sheet, currently used by the default pixel game. It was not generated or modified during integration. Compare the pre-edit sheet with `?art=pixel&sheet=original`. Automatic size correction stays off by default.

The current background props are documented in REFERENCE-SCENERY.md: original generated vehicle, drone and advertising tower assets replace the procedural animated layer. Reference screenshots are retained for inspiration only, not loaded by the game.
