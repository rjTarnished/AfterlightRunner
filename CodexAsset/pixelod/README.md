# Pixelod run trial

## Hand-authored run revision

Try `/?art=pixel&motion=pixelod-redrawn&practice=1` or remove practice for obstacles. This is separate from the older palette-only trials below. Default game remains unchanged.

`tools/redraw-pixelod-run.mjs` writes the reproducible source `tools/pixelod-work/run-redrawn.pixelscript` and builds it with Pixelod. The run's body and limbs are drawn with Pixelod polygons, lines, ellipses and layers. Only the head/ponytail is reused from frame 0 of the edited source, at fixed size. Eight keyed poses replace the old six, with opposing arm swings, fixed shirt-panel geometry, consistent belt/pouch/shoulder badge and same-size sneakers. There is no AI tweening or mesh warping. Cycle length stays approximately 0.545s at base speed (14.67 poses/s); exported frame durations are 68ms. Canvas is 115x115; document palette has 48 entries. Jump/slide and all other action artwork remain the existing edited sheet.

Two critique/fix rounds after the initial build (three rendered reviews):
- Initial render: feet clipped in some frames; angular joints had gaps; shoulder badge absent.
- Second render: moved shoe trajectories up 3px to keep them inside canvas, connected elbows/knees, added the consistent red shoulder badge and an upper-arm highlight.
- Third render: softened the outlined knee/elbow disks so they do not read as separate mechanical joints.

Limitations: body is simpler and more geometric than original AI art; head/ponytail are rigid apart from 1px body bob; constant shoe orientation and hand-authored trajectories still need aesthetic review. Lowest foot row varies across the intentional flight/contact poses; not automatically normalized. A consistent design is not proof of seamless motion or realistic foot contact. Action transitions can expose style differences because only run was redrawn. Browser checks verify all eight frames, jump/slide, pause, shadow and desktop/mobile loading, not subjective quality. Strips and in-game screenshots reviewed.

Rebuild final assets: `node tools/redraw-pixelod-run.mjs 3`. Outputs: `run-redrawn.sheet.png`, `.sheet.json`, `run-redrawn.gif`, `run-redrawn-display.json`, `run-redrawn-lint.json`; review strips `redraw-round-1.png` through `redraw-round-3.png`, onion preview `redraw-onion.png`, browser captures `preview-redrawn-desktop.png` / `preview-redrawn-mobile.png`. Keep original/default assets for comparison.

Source: ../character-illustratedEDIT.png, preserved unchanged. Tool: https://github.com/fatkovik/Pixelod-skill, installed locally at tools/vendor/pixelod. Local skill instructions have been adapted from the upstream author's absolute paths to this workspace; no Claude slash-command installation is required.

This is an import/export and palette experiment, not newly generated poses or anatomical repair. The six run silhouettes are extracted with the game's existing frame detector, placed on common 115x115 transparent canvases at half source resolution using nearest sampling, horizontally centered and bottom-aligned to match existing feet anchoring. Pixelod imports the complete strip with one shared palette, then its document API splits it into six 91ms frames tagged run. PNG/JSON and GIF export are performed by the CLI. Game playback retains 11fps and speed scaling; the display-height metadata compensates for half resolution. Other actions still use the original edited sheet.

Review pass 1: 32 colors. Inspected the strip and onion preview. The silhouette reads, but subtle hair/outfit shades are compressed. No attempt to rescale individual poses or fill transparent limb gaps based on lint.

Review pass 2: 48 colors. Retains more shading while keeping one palette across frames; exported for the primary comparison. Existing torso/clothing/limb differences remain. No claim that quantization or more colors fixes motion continuity. Screenshots inspected at desktop and mobile sizes.

Lint reports same-color isolated pixels, near colors, intentional transparent gaps, and a 30px silhouette-width change from frame 3 to 4. The width change is a compact-to-extended stride, not sufficient evidence to resize the character. Reports do not establish anatomical consistency, and the linter does not check the last-to-first frame transition. Do not blindly apply its warnings.

Run from the project root:

```
node tools/trial-pixelod.mjs 32
node tools/trial-pixelod.mjs 48
node tests/pixelod-browser.mjs
```

Browser tests require the local server on port 3000 and Chrome debugging on port 9224 (or CHROME_DEBUG_PORT). Both palettes are checked for frame playback, jump/slide transitions, paused frame freeze, shared actor/shadow texture and desktop/mobile captures. These checks verify integration, not subjective motion quality.

Compare:
- `/?art=pixel&motion=pixelod&practice=1` (48 colors)
- `/?art=pixel&motion=pixelod&colors=32&practice=1`
- `/?art=pixel&practice=1` (unchanged default)

Remove `practice=1` to play with obstacles. Work documents remain in tools/pixelod-work; strips, onion previews, GIFs, sheets, lint reports, display metadata and screenshots are in this directory. Runtime loads only the selected PNG and its metadata, not Pixelod or its dependencies. The upstream repository has no top-level license file in this installed copy; retain provenance and clarify tool licensing before redistributing its source.
