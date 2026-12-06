# Full-height entry, mantle/step-up and shoe trails

Update: the opaque pre-impact entrance described below has been superseded by visible full-height glazing. Pixel action copies also supersede the mantle texture. See SCENE-POLISH-V3.md for current behavior.

The district entrance is now a sealed opaque facade extending from the top to the bottom of the viewport and beyond its right edge. The previous small lab-preview sprite/mask is removed. Before the glass breaks there is no interior preview. At impact the next environment appears only on the other side of the full-height jamb; an opaque spatial mask moves with the doorway as the camera enters. There is no global opacity crossfade. The next1km boundary applies the reverse indoor-to-outdoor reveal.

`src/entry-view.js` isolates those display states from scenery drawing; `src/district-scene.js` draws the full-height facade, window/frame and fragments. Indoor/outdoor content stays opaque while it occupies its side of the entry. Existing lab assets, glass leap/shield poses, course reservations and1km spacing remain.

Built-in imagegen created the new sibling asset `mantle-step-v2.png`, six columns by two rows. Exact prompt and original reference role: `mantle-step-v2.json`. Original character images and core run/jump/slide animation are preserved. The dedicated slow climb now uses one consistent six-pose progression rather than a combination of differently proportioned sheets. Reach/pull/step timing is explicit and lasts1.9s. The new low step-up uses its own six poses and .92s path; its feet lift before advancing across the ledge. The previous negative reach target on74-unit ledges is eliminated. Contact transitions transfer from hand support to the actual front shoe at the final plant.

A sprite terrain mask occludes parts that are physically behind solid deck faces, while visible soles settle onto the top surface. Actual gaps remain unmasked. This prevents a leg/shoe being painted through the foreground floor while preserving hanging feet outside the wall. It does not repair temporary source anatomy.

`src/pose-feet.js` inspects existing immutable sprite pixels once to locate cyan shoes and their soles. Main-game trail samples use those landmarks after the final pose scale, hand/foot alignment and root correction. `src/motion-trail.js` stores separate world-space shoe paths, matches their order across frames, and draws their current endpoints directly at the shoes. Jump, wall-kick and slide effects remain; stationary hangs/climbs do not emit root-based streaks. Sampling and display freeze on pause. No original sprite pixels are edited.

Previews: `?training=glass`, `?training=step`, `?training=slowclimb`, `?practice=1`. Verification includes sealed/spatial entry states, low-step floor/lip bounds, shoe detection/transforms and frozen trail samples, plus real-input desktop/mobile entry, wall pull, step-up, jump/slide shoe attachment and existing contact/flow regressions.

Limits: new action art is temporary; individual hand articulation and proportions still need final art polish. It is a pose sequence, not a continuous skeleton/IK system. Actual Android-device performance remains unmeasured.
