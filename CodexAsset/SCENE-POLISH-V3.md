# Glass, pixel actions, lab variety and sniper retreat

Current art update: the user rejected the generated character restyles. Defaults are restored to mantle-step-v2.png and the encounter-actions-v3.png collapse row. The pixel-style copies described below are comparison-only at `?actionArt=pixel-trial`. Mechanics and scenery changes remain.

Full-height glazing retains the spatial indoor/outdoor boundary, with the next environment visible before impact. Steel mullions and translucent reflections replace the opaque sealed facade. Glass contact gives an 11-unit shake with a slower decay and layered low thud/glass sound when sound is enabled. Shake freezes on pause. Fragments begin moving at the actual leading-arm contact, 34 world units before the boundary.

Built-in imagegen edited existing sheets into versioned pixel-style copies, preserving pose count/order and originals. `mantle-step-pixel-v3.png` supplies six slow-mantle and six low-step poses. Only the bottom six forward-collapse frames of `encounter-actions-pixel-v4.png` are used; the existing dodge and core run/jump/slide are preserved. Nearest-neighbor sampling remains enabled. These are temporary pose sheets, not final anatomical cleanup or inbetween animation.

`indoor-layout.js` gives machinery and the visible maintenance deck a shared camera transform. Existing transparent art is cropped into separate fixture textures at runtime, with bases anchored to the deck. An eleven-bay authored sequence mixes coolant, cabinets, structural columns, doors, vents, consoles and stacked storage, with small deterministic variants. It no longer flips the entire machinery strip. A textured rear panorama still repeats at a slower depth; the indoor environment is not an unlimited unique panorama.

Sniper warning is 1 second, followed by a .9-second input window; focus pace remains 45% for player and pursuit together. A successful roll still lasts .7 seconds. After either outcome, the sniper hops backward/up and drops below a roof mask, becoming concealed before the encounter clears. Shot defeat advances the retreat through the simulation, so it also pauses correctly. Roof measurements require solid support beneath both boots and taller clearance around the body/rifle. Narrow views use a supported service housing on a measured solid roof when no clear natural perch is visible. The housing remains after the attacker leaves; wires cannot count as its foundation.

`sniper-connected-v2.png` and `sniper-connected-down-v2.png` preserve the supplied sniper identity, adding physical scope mounts and connected equipment. Level/downward poses keep level kneeling feet. Original supplied and previous edited textures are preserved. Exact prompts are in `scene-polish-v3-prompts.json`.

Previews: `?training=glass`, `?training=indoor`, `?training=step`, `?training=slowclimb`, `?training=sniper`. No physical Android-device profiling has been performed in this pass.

Verification: 82 passing simulation/unit checks; desktop/portrait entry-motion, contact, lab/platform, encounter and scene-polish browser checks. Visual review covered the transparent entrance, pixel mantle/collapse, grounded lab fixtures and both sniper retreat outcomes.
