# Surface contact and supplied sniper integration

Original `SNIPER.png` is a user-supplied generated game asset, not a reference-only image. It remains untouched. Built-in imagegen produced two sibling edits:

- `sniper-side-v1.png`: orthographic level side profile, navy armor/cyan lights/magenta visor retained. Exact prompt: `sniper-side-v1.json`.
- `sniper-down-v1.png`: downward-aiming upper-body/rifle pose with kneeling boots kept level. Exact prompt: `sniper-down-v1.json`.

The game uses the supplied design through these edited textures, selects a level/downward pose according to rooftop height relative to the runner, and mirrors the sprite toward the player. Boots stay anchored to the measured roof, rather than rotating the entire figure. Laser/trace endpoints use the selected muzzle location. These are two aiming poses, not a continuously rigged weapon; exact intermediate aim angles remain approximate.

`src/action-contact.js` stores measured normalized landmarks for existing trimmed action frames. Rendering pins those landmarks to actual ledge or box surfaces, with explicit release blends, without modifying original artwork or collision dimensions. Inspection overlays live only in `.browser-test/contact-landmarks.png`. Ledge pull palms were corrected from the right edge of a texture to the actual hand, which previously left a visible gap. Slow climbs retain the one-hand reach, then use existing supported press/crouch poses for the final pull instead of releasing into an unsupported pose.

Successful hand vaults plant on the top of the actual target box. Hop vaults retain their original poses with a small curved crest instead of a perfectly flat hover. Failed box rolls now have a separate six-pose presentation: approach/hand plant, forward body support across the box, recovery. The simulation no longer adds sixteen units of empty space above the box. Contact metadata is restricted to the matching default pixel character actions; alternate artwork keeps its own presentation.

Shot defeat uses only the six original chest-hit/forward-collapse poses from the encounter sheet. Removed inserted upside-down dodge-roll poses. The character advances forward visually while collapsing and then holds the final fallen pose; no loop or return to a run. The silhouette follows the displayed character horizontally, and the restrained initial injury overlay follows the revised position.

Core run/jump/slide frames, original images, hitboxes, traversal durations, pursuit rules, sniper timing and 2km district spacing remain intact. New normalized contact points improve surface attachment but do not repair temporary artwork anatomy or guarantee perfect hand articulation at every transition.

Verification: `npm.cmd run check`; `node tests/action-contact-browser.mjs` for actual surface attachment, hop/hand/failed vaults, one-way shot defeat and supplied sniper textures on desktop/mobile. Existing traversal, city/flow and encounter browser suites provide regression coverage. Local server and Chrome debugging9224 required for browser scripts.
