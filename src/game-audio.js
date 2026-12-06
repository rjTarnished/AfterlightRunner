import {assetUrl} from './asset-url.js';
export const SOUND_VOLUMES={coin:.15,boost:.28,jump:.23,slide:.12,land:.30,step_a:.10,step_b:.10,drone_shot:.52,metal_hit:.32,glass:.40,vault:.23,grab:.22,climb:.17,takedown:.48,hit:.40,warning:.24,counter:.19,clear:.09,start:.18,grind_loop:.11,drone_loop:.09};
export const EVENT_SOUNDS={coinPickup:'coin',boostPickup:'boost',openingShot:'drone_shot',airShot:'drone_shot',droneStomp:'metal_hit',grenadeThrow:'warning',grenadeBlast:'hit',openingImpact:'metal_hit',jump:'jump',slide:'slide',dive:'jump',vault:'vault',grab:'grab',climb:'climb',slowClimb:'climb',stepUp:'grab',wallContact:'grab',wallJump:'jump',wallMiss:'hit',roll:'slide',hit:'hit',lifeLost:'hit',glassBreak:'glass',districtLeap:'jump',sniperAim:'warning',sniperWindow:'warning',sniperDodge:'slide',officerWindup:'warning',officerDown:'takedown',katanaMilestone:'boost',katanaWindup:'counter',katanaSlash:'takedown',judoStart:'counter',judoImpact:'takedown',counterMiss:'warning',clear:'clear'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createGameAudio({base='CodexAsset/audio/',voiceLimit=12}={}){
 let context=null,master=null,limiter=null,analyser=null,enabled=false,active=false,volume=.7,ready=false,error=null,rawPromise=null,decodePromise=null,step=0;
 const raw=new Map(),buffers=new Map(),voices=new Set(),loops=new Map(),counts={},lastPlayed=[];
 const preload=()=>rawPromise||=(Promise.all(Object.keys(SOUND_VOLUMES).map(async name=>{const r=await fetch(assetUrl(base+name+'.wav'));if(!r.ok)throw Error('Audio file '+name+': '+r.status);raw.set(name,await r.arrayBuffer());})).catch(e=>{error=e.message;rawPromise=null;return false;}));
 const ramp=(gain,target,time=.04)=>{if(!context)return;gain.cancelScheduledValues(context.currentTime);gain.setValueAtTime(gain.value,context.currentTime);gain.linearRampToValueAtTime(target,context.currentTime+time);};
 function stopLoops(){for(const v of loops.values()){try{v.source.stop();}catch{}v.source.disconnect();v.gain.disconnect();}loops.clear();}
 function stop(){for(const v of voices){try{v.source.stop();}catch{}v.source.disconnect();v.gain.disconnect();}voices.clear();stopLoops();}
 async function setEnabled(value){
  enabled=value;if(!value){stop();return false;}
  try{
   if(!context){const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;context=new Audio();master=context.createGain();master.gain.value=volume;limiter=context.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=12;limiter.ratio.value=4;limiter.attack.value=.003;limiter.release.value=.12;analyser=context.createAnalyser();analyser.fftSize=512;master.connect(limiter);limiter.connect(analyser);analyser.connect(context.destination);}
   await context.resume();if(await preload()===false)return false;
   if(!decodePromise)decodePromise=Promise.all([...raw].map(async([name,data])=>buffers.set(name,await context.decodeAudioData(data.slice(0))))).then(()=>{ready=buffers.size===Object.keys(SOUND_VOLUMES).length;});
   await decodePromise;return enabled&&ready;
  }catch(e){error=e.message;enabled=false;stop();return false;}
 }
 function play(name,{gain=1,rate=1,preview=false}={}){
  if(!enabled||!ready||!context||context.state!=='running'||(!active&&!preview)||!buffers.has(name))return false;
  const now=context.currentTime;
  // Preserve the supplied coin sample's pitch and character.
  if(voices.size>=voiceLimit){const oldest=voices.values().next().value;try{oldest.source.stop();}catch{}oldest.source.disconnect();oldest.gain.disconnect();voices.delete(oldest);}
  const source=context.createBufferSource(),node=context.createGain();source.buffer=buffers.get(name);source.playbackRate.value=rate;node.gain.value=(SOUND_VOLUMES[name]||.2)*gain;source.connect(node);node.connect(master);const voice={source,gain:node};voices.add(voice);source.onended=()=>{voices.delete(voice);source.disconnect();node.disconnect();};source.start();counts[name]=(counts[name]||0)+1;lastPlayed.push(name);if(lastPlayed.length>24)lastPlayed.shift();return true;
 }
 function loop(name,amount,rate=1){
  if(!enabled||!ready||!active||!context)return;
  let v=loops.get(name);
  if(!v&&amount>.001){const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffers.get(name);source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(master);source.start();v={source,gain,target:0};loops.set(name,v);}
  if(v){v.target=(SOUND_VOLUMES[name]||.1)*amount;v.gain.gain.setTargetAtTime(v.target,context.currentTime,.09);v.source.playbackRate.setTargetAtTime(rate,context.currentTime,.08);}
 }
 void preload();
 return {preload,setEnabled,play,stop,setActive(value){active=value;if(!value)stop();else if(enabled&&context?.state==='suspended')void context.resume().catch(e=>{error=e.message;});},setVolume(value){volume=clamp(Number(value)||0,0,1);if(master)ramp(master.gain,volume);},
  event(e){if(e.type==='slide'&&e.fromLanding)return;if(e.type==='sniperDodge'||(e.type==='hit'&&e.obstacle==='sniper'))play('drone_shot',{gain:.8});const name=EVENT_SOUNDS[e.type];if(name)play(name,{gain:e.type==='openingImpact'?.85:1});},
  footstep(){play(step++%2?'step_b':'step_a',{rate:.96+Math.random()*.08});},
  update(run,{running,skating=false}={}){
   if(!running||run.state!=='running'){if(loops.size)stopLoops();return;}
   const grind=skating&&run.pickups?.remaining>0?run.pickups.strength:0;
   const drone=run.pursuit?clamp(1-run.pursuit.gap/1300,.12,1)*(run.intro?1.4:1):0;
   loop('grind_loop',grind,.85+Math.min(1.2,run.speed/440)*.22);loop('drone_loop',drone,run.pursuit?.warning?1.1:1);
  },snapshot(){let peak=0;if(analyser){const data=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(data);for(const n of data)peak=Math.max(peak,Math.abs(n));}return {enabled,active,ready,loaded:buffers.size,context:context?.state||'uninitialized',voices:voices.size,loops:[...loops].filter(([,v])=>v.target>.001).map(([name])=>name),counts:{...counts},lastPlayed:[...lastPlayed],volume,peak,error};}
 };
}
