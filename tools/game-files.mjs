import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {SOUND_VOLUMES} from '../src/game-audio.js';

export const spriteRoot = 'Assets/Sprites/';

export async function gameFiles(root) {
  const art = [
    'afterlight-title.png', 'MENUMUSIC.mp3', 'ingamemusic.mp3', 'katana-courier-actions-v1.png', 'officer-katana-collapse-v1.png',
    'pursuer-drone-v2.png', 'character-courier-v1.png', 'character-pixel-actions-v2.png',
    'character-illustratedEDIT.png', 'character-pixel.png', 'character-illustrated.png',
    'character-pixel-run-v2.png', 'district-mid-v2.png', 'background-pixel.png', 'background-illustrated.png',
    'scenery-car-v1.png', 'scenery-drone-v1.png', 'scenery-ad-tower-v1.png', 'traversal-actions-v1.png',
    'hand-vault-v1.png', 'encounter-actions-v3.png', 'balcony-residents-v1.png',
    'env1-far-v3.png', 'env2-far-v3.png', 'env2-mid-v3.png', 'env3-garden-rooftops.png', 'pixelod/hud-coin.png', 'sniper-connected-v2.png',
    'sniper-connected-down-v2.png', 'baton-officer-actions-v1.png', 'wet-catwalk-facade-v1.png',
    'wet-catwalk-facade-v1.json', 'landing-glass-actions-v1.png', 'runner-props-v1.png',
    'indoor-lab-back-v2.png', 'indoor-lab-mid-v2.png', 'indoor-lab-props-v3.png',
    'mantle-step-pixel-v3.png', 'mantle-step-v2.png', 'encounter-actions-pixel-v4.png',
    'shoulder-throw-bat-officer.png', 'shoulder-throw-pair-v2.png', 'wall-climb-reference-v1.png',
    'boost-skate-v1.png', 'pixelod/bat-officer-fullbody.sheet.png', 'pixelod/bat-officer-fullbody.sheet.json',
    'courier-pixel-v2/courier-pixel-v2.sheet.png', 'courier-pixel-v2/courier-pixel-v2.sheet.json',
    'courier-pixel-v2/display.json',
    ...['32','48','redrawn'].flatMap(variant => ['.sheet.png','.sheet.json','-display.json']
      .map(ext => 'pixelod/run-' + variant + ext)),
    ...Object.keys(SOUND_VOLUMES).map(name => 'audio/' + name + '.wav'),
  ];
  const spriteConfig = JSON.parse(await readFile(join(root, spriteRoot, 'animations.json'), 'utf8'));
  const files = ['index.html','style.css','node_modules/pixi.js/dist/pixi.mjs',
    ...art.map(file => 'CodexAsset/' + file),
    spriteRoot + 'animations.json',
    ...Object.values(spriteConfig.animations).map(({image}) => spriteRoot + image)];
  return files;
}
