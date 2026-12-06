# Afterlight project guidance

- Build a polished portfolio parkour runner for Android, inspired by Vector's fluid movement. Automatic forward motion, readable obstacle sequences, and momentum take priority over platforming.
- Read PROJECT_STATE.md before making changes. Update it after substantial work with implementation state, verification, limitations, and next steps.
- Current animation assets are temporary. Preserve original artwork; edited copies have documented artifacts.
- Main game is index.html / src/game.js. Sprite inspection remains at sprite-test.html.
- Keep gameplay simulation independent of rendering in src/runner.js. Use npm.cmd run check for verification.


<!-- afterlight-installed-skills -->
## Project-local skills

Read the relevant SKILL.md before using a project-local skill. Load supporting references only as needed. User instructions and current environment permissions take precedence.

- Browser playtests and screenshots: [webapp-testing](skills/webapp-testing/SKILL.md).
- Pixel-art editing, onion previews and sprite export: [pixelart](skills/pixelart/SKILL.md). Local CLI: tools/vendor/pixelod/pixelart.js. Preserve originals and keep trials opt-in until visually reviewed.
- Measured loading/runtime optimization: [performance](skills/performance/SKILL.md). Supplement page metrics with game frame-time and device measurements.
- Palette and character/obstacle readability: [color-expert](skills/color-expert/SKILL.md).
- Packaging the game for Android with Capacitor: [webapp-to-capacitor](skills/webapp-to-capacitor/SKILL.md).
- Android WebView startup, jank and memory profiling: [capacitor-performance](skills/capacitor-performance/SKILL.md).
- Capacitor Google Play release preparation: [capacitor-app-store](skills/capacitor-app-store/SKILL.md).

These are instructions and supporting files. Install tools or services only when needed for an authorized task. Reverify time-sensitive SDK and store requirements against official documentation.
