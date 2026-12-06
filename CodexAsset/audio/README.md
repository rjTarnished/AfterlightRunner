# Afterlight sound set

20 original 8-bit-style synthesized effects plus the user-supplied coin sound, exported as mono PCM16 WAV at 44.1 kHz. Total pack size is approximately 895 kB. The coin uses the first isolated hit from CodexAsset/coindsound.mp4; other sounds use no recordings or sample libraries.

Regenerate with `npm.cmd run build:sounds`. coin-override.json preserves the imported coin through rebuilds. The deterministic recipes for the other effects are in `tools/synthesize-sounds.mjs`; `manifest.json` records durations, levels, loop flags and waveform checks.

Use `/sound-test.html` to audition the game mix and download individual files. Drone and grind textures preview one pass there, and loop during play. The game sound button is off by default and remembers the user's choice. Playback unlocks on a user gesture.

The runtime mix in `src/game-audio.js` keeps warnings and impacts distinct, varies footstep pitch, limits short voices to 12, fades ground-grind/drone loops, and stops playback when paused or muted. Pulse and triangle waves carry movement and cue tones. Clocked noise supplies percussion and textures, with a circular noise table for the continuous grind and drone loops.

The supplied coin hit is trimmed to0.847s with brief edge fades, mono44.1kHz conversion and matched peak level. Playback preserves its recorded pitch. Previous synthesized coin versions remain in archive/.
