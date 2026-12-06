# Original scenery from user references

Generated with the built-in imagegen tool on 2026-11-18. These are new pixel-art designs; the supplied reference files are retained separately and are not loaded by the game.

## Assets

- `scenery-car-v1.png`: a compact cargo hover-van with a squared cabin, cargo rack and underbody lift fans. Different silhouette and detailing from the reference sports vehicle.
- `scenery-drone-v1.png`: a dark faceted utility drone with fins and an amber sensor. Different shape and features from the white spherical reference drone.
- `scenery-ad-tower-v1.png`: stacked original flower, headphone and tea advertisements with fictional LUMA / AFTER HOURS / MOON TEA branding. No reference posters, logos or people used in the game.

`src/reference-scenery.js` places two instances of each asset at different depths. Positions depend only on camera scroll. No independent flight, hovering, pulsing, scanning or flashing. The previous procedural living-city layer and animated rain overlay are disconnected. Character and mechanics are unchanged.

The inspiration images remain source references, not game-distribution assets. Exclude files named REFERENCE from any future production asset bundle. No claim is made about the provenance or licensing of the supplied reference files.

## Final generation prompts

### Hover vehicle

Use case: stylized-concept. Create an ORIGINAL transparent pixel-art game asset, one futuristic hover courier vehicle for a 2D side-scrolling cyberpunk city. Input 1 is ONLY an industrial design inspiration reference, NOT an edit target: do NOT reproduce its silhouette, nose, turbine arrangement, panel lines, manufacturer, logos or recognizable exact design. Input 2 is ONLY palette/pixel-rendering reference for the game's city. Design our own compact two-seat urban air courier: sturdy rounded rectangular cabin, short flat forward nose facing RIGHT, dark petrol-blue ceramic body, two small offset circular ducted lift fans beneath a squared rear cargo rack, pale cyan canopy, narrow amber navigation lamps and restrained magenta trim. Slightly worn utilitarian delivery vehicle rather than a sleek sports car. Strict side elevation, readable silhouette, no perspective vanishing point. Attractive professional 2D pixel art with deliberate crisp pixel clusters, dark outlines, limited navy/teal/cyan/amber palette, about 160 logical pixels wide enlarged nearest neighbor. Whole vehicle centered, ample transparent padding, no ground, no scene, no cast shadow, no labels or text, no watermark. Genuine transparent alpha background. No exact objects from the inspiration image.

### Utility drone

Use case: stylized-concept. Asset: one original utility drone for a 2D pixel cyberpunk side-scrolling runner. Input1 is ONLY functional inspiration: a hovering compact urban robot; do NOT copy its white sphere shape, large cyan circular side fan, orange bars, exact housing or any recognizable features. Input2 supplies only the navy/teal pixel city palette. Invent a different original design: squat hexagonal dark-indigo body with chamfered armored corners, three short folded stabilizer fins, one small rectangular amber optical sensor at the front facing RIGHT, a teal illuminated lower ring, tiny rear cargo hook, compact and friendly industrial maintenance robot. Strict side-on 2D view, clean silhouette, no branded symbols, no text. Professional handcrafted-looking pixel art, consistent dark outlines, deliberate square clusters, restrained cyan and amber highlights, about 64 logical pixels tall enlarged nearest neighbor. Entire drone centered with plenty of padding on genuinely transparent alpha background. No scenery, ground, shadow, beams or UI. This is an original design inspired by the category, not a recreation of the reference.

### Advertising tower

Use case: stylized-concept. Asset: ORIGINAL vertical holographic advertising tower cutout for a 2D pixel-art cyberpunk city game. Inputs1-3 are mood/category references ONLY: stacked luminous advertising on very tall facades. Do not reproduce their compositions, posters, logos, character likenesses, brand names, slogans, typography, or exact buildings. Input4 gives only the game's pixel-art palette. Invent our own tall narrow facade-mounted holographic column, straight FRONT/SIDE-ELEVATION view with parallel vertical edges, not looking upward. A dark petrol metal tower rim containing three original stacked ad panels: top an abstract cyan geometric flower logo with tiny original text 'LUMA'; middle a magenta/coral futuristic headphone silhouette above original text 'AFTER HOURS'; bottom an amber vapor-tea cup with original text 'MOON TEA'. Original designs and iconography only, no real brands or recognizable people. Thin cyan rails, subtle pixel scanline texture baked into the illustration, weathered mounting brackets, beautiful restrained neon light spill. Entire tower isolated on genuine transparent alpha with padding around all sides, roughly 1:4 width/height, professional 2D pixel art about 96x384 logical pixels enlarged nearest-neighbor, crisp coherent square clusters, limited navy/cyan/magenta/amber palette. No animation, no surrounding buildings, street, sky, characters, watermark or copied reference content. Keep dark structure readable and text secondary to original graphics.

