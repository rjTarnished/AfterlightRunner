# Open district background

The default pixel scene uses two original generated images: `district-far-v2.png` (opaque skyline) and `district-mid-v2.png` (transparent apartment silhouettes). The supplied GIF informed depth, exposed structure and urban activity, not copied buildings or layouts. Prompts and provenance are in `district-v2-prompts.json`.

Far and near layers scroll at 5.5% and 22% of world speed, with matching vertical parallax. Adjacent tiles alternate reflection, matching each shared image edge. Neither layer contains baked people, vehicles or lettering, so reflection cannot reverse those elements. Residents, atmospheric effects and existing original scenery remain separate.

`src/district-layout.js` records measured balcony floors. Residents and rails share their image transform. The midground extends to the viewport bottom, showing the city beneath thin steel decks. World-anchored braces and columns replace the broad opaque facade; rendered deck spans follow the existing collision surfaces without a duplicate lower floor under raised roofs. Climbable faces retain visible vertical supports.

Original artwork remains untouched. `?legacyCity=1` retains the previous city/facade for comparison. Character frames, collision dimensions, obstacle timing and pursuit rules are unchanged. Generated architecture repeats and is still prototype artwork; real-device Android performance remains unmeasured.
