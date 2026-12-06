# Forward hard landing and authored district crossing

Built-in imagegen created `landing-glass-actions-v1.png`, preserving all previous character artwork. Exact prompt/reference role is recorded in `landing-glass-actions-v1.json`. Six columns by three rows:

1. Forward roof descent, legs underneath, hands preparing to brace.
2. Feet-first crouch, palms brace, one-knee recovery, forward running recovery. No backward fall or upside-down roll.
3. Leap, forearms shielding face, protected shoulder-first passage, descent and landing.

These replace only the default pixel character's missed-ledge drop/recovery and add the new glass action. Original six-frame run/jump/slide clips, box actions, prepared slide-off roll and sniper defeat remain distinct. Missed ledge slides retain their existing nonfatal speed/combo/pursuit penalty.

Districts now alternate every **1km** (`ENVIRONMENT_DISTANCE=12000`, twelve simulation units/metre). The sequence is deterministic and automatic: launch about22m before the kilometre boundary, break the window with protected forearms near the boundary, fall/land about17m inside, run through the entry area, and regain control about63m beyond the boundary. The entire environment then remains indoors until the next1km crossing returns the runner outdoors. The scene change fades behind the interior beginning about18m inside. No random district selection or new QTE is used for this crossing.

`src/district-transition.js` owns the sequence, input lock, phase changes and glass/landing/exit events. `src/district-scene.js` renders the window frame, broken pane remnants, bounded fragments, office windows/desks/services, floor and open exit. Geometry is anchored in world coordinates and freezes with pause. The building remains behind the runner until it scrolls out after exit.

Normal pixel play reserves obstacles and snipers around each crossing and trims raised roof profiles out of its passage, keeping the physical floor continuous at ground level. The transition keeps forward pace and does not charge a mistake or hard-landing penalty. Other isolated training, practice and classic routes retain their existing behavior. Preview: `?training=glass`; missed landing preview: `?training=drop`.

Checks: simulation tests for phase order, single break/exit, blocked competing input, clear terrain/obstacle corridor, 1km boundaries and two simulated minutes with terrain, pursuit and snipers. `tests/glass-transition-browser.mjs` checks new descent/recovery clips, guarded leap/break, interior landing/run, outdoor exit, pause, reverse district transition and desktop/portrait with the local server and Chrome debugging9224.

Limits: generated action proportions/details remain temporary. The interior is code-drawn prototype scenery, and glass is a bounded cosmetic effect rather than destructible physics. The crossing is an authored automatic passage, not a freely navigable interior. Android-device performance/touch timing still needs physical-device verification.

Full indoor district: `src/indoor-scene.js` fills the complete viewport with opaque interior walls, ceiling lights/ducts, server bays, monitors, furniture and floor. It renders behind actual platforms/obstacles so gameplay remains visible. Outdoor city/traffic/residents/weather layers are hidden once fully inside, and normal rooftop sniper scheduling is suspended. The pursuit drone and normal movement/obstacles continue. Immediate preview: `?training=indoor`. The entry room is a handoff into the full interior, not an outdoor exit.
