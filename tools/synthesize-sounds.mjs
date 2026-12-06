import {mkdir,writeFile,readFile} from 'node:fs/promises';
const rate=44100,root=new URL('../CodexAsset/audio/',import.meta.url);await mkdir(root,{recursive:true});
const specs={coin:[.20,'chime'],boost:[.78,'boost'],jump:[.14,'jump'],slide:[.36,'friction'],land:[.27,'land'],step_a:[.09,'step'],step_b:[.10,'step'],drone_shot:[.33,'skid',false,'slide'],metal_hit:[.17,'metal'],glass:[.85,'glass'],vault:[.25,'vault'],grab:[.19,'grab'],climb:[.38,'climb'],takedown:[.46,'slam'],hit:[.48,'hit'],warning:[.24,'warning'],counter:[.23,'counter'],clear:[.13,'clear'],start:[.34,'start'],grind_loop:[1,'grind',true],drone_loop:[2,'drone',true]};
const pi=Math.PI*2,sin=(f,t)=>Math.sin(pi*f*t),decay=(t,k)=>Math.exp(-Math.max(0,t)*k);
let seed=1;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296*2-1;}
const pulse = (phase, width = 0.25) => phase - Math.floor(phase) < width ? 1 : -1;
const triangle = phase => 1 - 4 * Math.abs(phase - Math.floor(phase) - 0.5);
const hz = note => 440 * 2 ** ((note - 69) / 12);

function melody(t, beat, notes, width = 0.25) {
  const index = Math.floor(t / beat);
  const note = notes[index];
  if (note == null) return 0;

  const age = t - index * beat;
  const envelope = Math.min(1, age / 0.003, (beat - age) / 0.009);
  const phase = hz(note) * age;
  return (0.75 * pulse(phase, width) + 0.25 * triangle(phase / 2)) * envelope * decay(age, 8);
}

function glide(t, from, to, duration) {
  const age = Math.min(t, duration);
  return from * age + (to - from) * age ** 2 / (2 * duration) + to * (t - age);
}

function chipEffect(kind, name, t, noise) {
  switch (kind) {
    case 'boost': return melody(t, 0.10, [55, 62, 67, 71, 74, 79, 83]);
    case 'jump': return melody(t, 0.057, [55, 62], 0.5) * decay(t, 6);
    case 'friction': {
      const envelope = Math.min(1, t / 0.031) * decay(t, 8);
      const grain = 0.76 + 0.24 * triangle(glide(t, 58, 22, 0.29));
      return noise * grain * envelope;
    }
    case 'land': return (0.72 * triangle(glide(t, 170, 57, 0.075)) + 0.35 * noise) * decay(t, 29);
    case 'step': return (0.65 * triangle(glide(t, name === 'step_a' ? 158 : 185, 68, 0.035)) + 0.3 * noise) * decay(t, 59);
    case 'skid': {
      const envelope = Math.min(1, t / 0.025) * decay(t, 9);
      const chatter = 0.78 + 0.22 * triangle(t * 34);
      return noise * envelope * chatter;
    }
    case 'metal': {
      const bounce = t - 0.041;
      const strike = noise * (decay(t, 110) + (bounce >= 0 ? 0.42 * decay(bounce, 148) : 0));
      const body = 0.40 * triangle(213 * t + 0.25) * decay(t, 54);
      const edge = 0.22 * triangle(487 * t + 0.25) * decay(t, 75);
      return strike + body + edge;
    }
    case 'glass': return 0.7 * noise * decay(t, 11) + 0.36 * melody(t, 0.032, [94, 87, 92, null, 83, 88, 76], 0.125) * decay(t, 6);
    case 'vault': return melody(t, 0.074, [55, 67, 74], 0.125) * decay(t, 5);
    case 'grab': return (0.63 * pulse(glide(t, 440, 208, 0.045), 0.125) + 0.3 * noise) * decay(t, 35);
    case 'climb': return 0.7 * melody(t, 0.083, [52, null, 59, 64]) + 0.24 * noise * decay(t, 25);
    case 'slam': return (0.72 * triangle(glide(t, 240, 44, 0.095)) + 0.48 * noise) * decay(t, 15);
    case 'hit': return 0.82 * melody(t, 0.085, [55, 51, 43], 0.5) * decay(t, 5) + 0.32 * noise * decay(t, 24);
    case 'warning': return melody(t, 0.056, [81, null, 81], 0.5);
    case 'counter': return melody(t, 0.066, [72, 79, 84], 0.125);
    case 'clear': return melody(t, 0.055, [76, 81]);
    case 'start': return melody(t, 0.08, [60, 64, 67, 72]);
    case 'grind': return noise * (0.65 + 0.22 * triangle(t * 19)) + 0.13 * triangle(t * 96);
    case 'drone': return (0.62 * triangle(t * 55) + 0.21 * pulse(t * 110 + 0.06, 0.125)) * (0.82 + 0.18 * triangle(t * 3)) + 0.10 * noise;
  }
}


let coinOverride=null;try{coinOverride=JSON.parse(await readFile(new URL('coin-override.json',root),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const manifest={format:'PCM16 mono WAV',sampleRate:rate,provenance:coinOverride?'Original 8-bit-style procedural effects plus a user-supplied coin sample; see per-sound source.':'Original deterministic procedural synthesis; no external samples.',generator:'tools/synthesize-sounds.mjs',sounds:{}};
for(const [name,[duration,kind,loop=false,seedName=name]] of Object.entries(specs)){
 if(name==='coin'&&coinOverride){const data=await readFile(new URL(coinOverride.file,root));await writeFile(new URL('coin.wav',root),data);manifest.sounds.coin={...coinOverride.stats,file:'coin.wav',source:coinOverride.source,origin:coinOverride.origin,processing:coinOverride.processing};continue;}
 seed=[...seedName].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,17);const count=Math.round(duration*rate),white=Float64Array.from({length:count},random),out=new Float64Array(count);let low=0,slow=0;
 const noiseRate = kind === 'skid' ? 1450 : kind === 'friction' ? 2350 : 5512;
 const chipNoise = Float64Array.from({length: Math.round(duration * noiseRate)}, random);
 for(let i=0;i<count;i++){
  const t=i/rate,n=white[i];low+=(n-low)*.22;slow+=(n-slow)*.025;const hiss=low-slow;
  let v=0;
  switch(kind){
   case 'chime':{
    // A damped coin clack followed by a small inharmonic metal ring.
    const click=.65*hiss*decay(t,220)+.40*sin(690,t)*decay(t,125)+.12*sin(2053,t)*decay(t,160);
    const d=t-.021,ring=d>=0?Math.min(1,d/.002)*(.38*sin(918,d)+.21*sin(1433,d)+.07*sin(2257,d))*decay(d,25):0;
    v=click+ring;break;
   }
   default: {
    // Clocked noise with a short transition between levels. Wrap the table for loops.
    const tick = i * chipNoise.length / count;
    const slot = Math.floor(tick);
    const blend = Math.min(1, (tick - slot) * 4);
    const previous = chipNoise[(slot + chipNoise.length - 1) % chipNoise.length];
    const noise = previous + (chipNoise[slot] - previous) * blend;
    v = chipEffect(kind, name, t, noise);
   }
  }
  const envelope=loop?1:Math.min(1,t/.0025)*Math.min(1,(duration-t)/.018);out[i]=v*envelope;
 }
 const mean=out.reduce((a,b)=>a+b,0)/count;let peak=0;for(let i=0;i<count;i++){out[i]-=mean;peak=Math.max(peak,Math.abs(out[i]));}
 const gain=.82/Math.max(.001,peak);let square=0,maxJump=0;const wav=Buffer.alloc(44+count*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(count*2,40);
 for(let i=0;i<count;i++){const sample=out[i]*gain;square+=sample*sample;if(i)maxJump=Math.max(maxJump,Math.abs(sample-out[i-1]*gain));wav.writeInt16LE(Math.round(sample*32767),44+i*2);}
 await writeFile(new URL(name+'.wav',root),wav);manifest.sounds[name]={file:name+'.wav',duration,loop,peak:.82,rms:Math.sqrt(square/count),bytes:wav.length,wrapDifference:loop?Math.abs(out[0]-out[count-1])*gain:null,maxSampleJump:maxJump};
}
await writeFile(new URL('manifest.json',root),JSON.stringify(manifest,null,2)+'\n');console.log('Exported '+Object.keys(specs).length+' game WAV effects to '+root.pathname);
