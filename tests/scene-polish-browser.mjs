import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:'+(process.env.CHROME_DEBUG_PORT||9224),target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pending=new Map(),errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);};
const send=(method,params={})=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(method+' timeout')),15000);pending.set(++id,m=>{clearTimeout(timer);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);});ws.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};const sleep=ms=>new Promise(r=>setTimeout(r,ms)),snap=()=>evaluate('window.runnerSnapshot?.()');
async function waitFor(fn,label,ms=9000){for(let t=0;t<ms;t+=15){const s=await snap();if(s&&fn(s))return s;await sleep(15);}throw Error(label+' '+JSON.stringify(await snap()));}
async function load(query){await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&encounters=legacy&'+query});await waitFor(s=>s.loaded,'load');await evaluate("document.getElementById('start').click()");}
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code});};
async function capture(name){await evaluate("document.getElementById('pause').click()");await evaluate("document.getElementById('paused').hidden=true");await writeFile('CodexAsset/'+name+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));await evaluate("document.getElementById('resume').click()");}
function balconies(s){assert.ok(s.cityLife.visible<=4);for(const p of s.cityLife.groundedResidents)assert.ok(Math.abs(p.soleY-p.floorY)<.001,JSON.stringify(p));assert.deepEqual(s.city.carFacing,['left','left']);}
function feetMatch(s){assert.ok(s.trail.feet.length>0);for(const a of s.trail.feet)assert.ok(s.poseFeet.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<.01),JSON.stringify(s.trail));}
try{
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await load('training=glass');await waitFor(s=>s.districtTransition?.broken&&s.impactShake>4,'glass impulse');
 await evaluate("document.getElementById('pause').click()");const held=await snap();await sleep(150);assert.equal((await snap()).impactShake,held.impactShake);await evaluate("document.getElementById('resume').click()");
 await load('training=indoor');let s=await waitFor(s=>s.indoorScene.fixtures?.length,'indoor layout');assert.equal(s.indoorScene.mirrored,false);assert.ok(new Set(s.indoorScene.bayKinds).size>=4);
 for(let i=0;i<12;i++){s=await snap();for(const p of s.indoorScene.fixtures)assert.equal(p.soleY,p.floorY);await sleep(30);}await capture('preview-indoor-variety-v3');
 for(const outcome of ['dodge','hit']){
  await load('training=sniper');await waitFor(s=>s.sniper.phase==='window','window');assert.equal((await snap()).sniper.duration,.9);assert.ok((await snap()).sniperPlacement,'visible sniper on first encounter');
  if(outcome==='dodge')await key('ArrowDown');else await waitFor(s=>s.shot,'shot');
  await waitFor(s=>s.sniperPlacement?.retreat.t>.25&&s.sniperPlacement.retreat.t<.5,'hop above roof');s=await snap();assert.ok(s.sniperPlacement.actorY<s.sniperPlacement.roofY);await capture('preview-sniper-hop-'+outcome);
  await waitFor(s=>s.sniperPlacement?.retreat.t>.7,'drop behind roof');s=await snap();assert.ok(s.sniperPlacement.actorY>s.sniperPlacement.roofY);await capture('preview-sniper-cover-'+outcome);
  if(outcome==='hit'){await waitFor(s=>s.sniperPlacement?.retreat.hidden,'attacker concealed');assert.equal((await snap()).sniperPlacement.visible,false);await waitFor(s=>s.mode==='dead','collapse completed');}
  else await waitFor(s=>s.sniper.phase==='idle','dodge complete');
 }
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await load('training=indoor');await waitFor(s=>s.indoorScene.fixtures?.length,'mobile indoor layout');await capture('preview-indoor-variety-mobile-v3');s=await snap();for(const p of s.indoorScene.fixtures)assert.equal(p.soleY,p.floorY);
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('Scene polish QA passed: glass impulse/pause, grounded varied indoor bays, faster dodge, visible roof-occluded retreat after both outcomes, desktop/mobile.');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id);}
