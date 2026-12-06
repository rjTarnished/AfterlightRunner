import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {SOUND_VOLUMES,EVENT_SOUNDS} from '../src/game-audio.js';
test('all named effects have decodable bounded PCM waveforms and controlled peaks',async()=>{
 const root=new URL('../CodexAsset/audio/',import.meta.url),manifest=JSON.parse(await readFile(new URL('manifest.json',root),'utf8'));assert.equal(Object.keys(manifest.sounds).length,21);
 let total=0;
 for(const name of Object.keys(SOUND_VOLUMES)){
  const file=await readFile(new URL(manifest.sounds[name].file,root));total+=file.length;assert.equal(file.toString('ascii',0,4),'RIFF');assert.equal(file.toString('ascii',8,12),'WAVE');assert.equal(file.readUInt16LE(22),1);assert.equal(file.readUInt32LE(24),44100);assert.equal(file.readUInt16LE(34),16);assert.equal(file.readUInt32LE(40),file.length-44);
  let peak=0,square=0;for(let i=44;i<file.length;i+=2){const n=file.readInt16LE(i)/32768;peak=Math.max(peak,Math.abs(n));square+=n*n;}assert.ok(peak>.1&&peak<.9,name);assert.ok(Math.sqrt(square/((file.length-44)/2))>.01,name);
  if(manifest.sounds[name].loop)assert.ok(manifest.sounds[name].wrapDifference<=manifest.sounds[name].maxSampleJump+.001,name+' seamless wrap');
 }
 const override=JSON.parse(await readFile(new URL('coin-override.json',root),'utf8'));assert.deepEqual(await readFile(new URL('coin.wav',root)),await readFile(new URL(override.file,root)),'active coin preserves the supplied sample');
 assert.ok(total<1500000,'mobile-sized audio pack');for(const name of Object.values(EVENT_SOUNDS))assert.ok(manifest.sounds[name]);
});
