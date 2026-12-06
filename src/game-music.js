import {assetUrl} from './asset-url.js';
export function createGameMusic(button) {
  const tracks = {
    menu: new Audio(assetUrl('CodexAsset/MENUMUSIC.mp3')),
    running: new Audio(assetUrl('CodexAsset/ingamemusic.mp3')),
  };
  for (const track of Object.values(tracks)) {
    track.loop = true;
    track.preload = 'none';
    track.volume = 0.32;
  }
  let enabled = false;
  let mode = 'menu';
  let unlocked = false;
  let current = null;
  try { enabled = localStorage.getItem('afterlight-music') === 'on'; } catch {}

  function update() {
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'Mute music' : 'Enable music');
    button.title = enabled ? 'Music on' : 'Music off';
    const next = enabled && unlocked && !document.hidden ? tracks[mode] : null;
    for (const track of Object.values(tracks)) if (track !== next) track.pause();
    current = next || null;
    if (current?.paused) void current.play().catch(() => {});
  }

  button.addEventListener('click', () => {
    unlocked = true;
    enabled = !enabled;
    try { localStorage.setItem('afterlight-music', enabled ? 'on' : 'off'); } catch {}
    update();
  });
  document.addEventListener('visibilitychange', update);
  update();
  return {
    setMode(next) {
      mode = next;
      if (navigator.userActivation?.hasBeenActive) unlocked = true;
      update();
    },
    snapshot: () => ({enabled, playing: !!current && !current.paused, track: current ? mode : null, time: current?.currentTime || 0}),
  };
}
