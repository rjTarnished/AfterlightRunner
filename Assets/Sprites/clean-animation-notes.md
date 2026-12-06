# Cleaned animation test assets

The browser test loads only `clean-run.png`, `clean-jump.png`, `clean-hop.png`, and `clean-vault.png`, declared in `animations.json`. Originals are preserved. All four copies were edited using the built-in image generation tool.

The visible repeated LUDO text and purple backgrounds were removed. The hop-over copy also removes the gray box from the source frames. Some colored fringes and reconstruction artifacts remain around character edges. These are test assets, not pixel-identical lossless restorations. The tool changed canvas resolutions; the loader uses rounded 6 × 6 boundaries and trims transparent cell padding before aligning feet. Gameplay motion is controlled by physics rather than the sprite's original offsets inside its sheet.

## Prompt set

Shared prompt for each source: "Clean this game animation spritesheet. Remove every repeated LUDO text watermark, all purple watermark motifs and background pixels. Preserve all 36 character poses, exact positions, order and orientation in a regular six columns by six rows grid. Preserve character identity, teal hoodie with white stripes, dark pants and orange-white shoes. Genuine transparent background, crisp antialiased edges without colored fringes or leftover specks. Do not crop poses. No text, watermark, platforms, floor, props or shadows. Keep original canvas dimensions if possible; otherwise preserve equal 6 × 6 cell geometry. Do not merge or rearrange cells."

Applied separately to the run, high jump, forward hop, and hop-over source PNGs. The hop-over edit additionally requested: "Remove all gray boxes, blocks and obstacles from every cell, leaving only the character. Reconstruct hidden shoe/body parts naturally. No remaining object or shadow."
