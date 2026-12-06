import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:'+(process.env.CHROME_DEBUG_PORT||9224),target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pending=new Map(),errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))errors.push(m.params.args.map(a=>a.value||a.description));};
const send=(method,params={})=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(method+' timeout')),15000);pending.set(++id,m=>{clearTimeout(timer);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);});ws.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};const sleep=ms=>new Promise(r=>setTimeout(r,ms)),snap=()=>evaluate('window.runnerSnapshot?.()');
async function waitFor(fn,label,ms=9000){for(let t=0;t<ms;t+=15){const s=await snap();if(s&&fn(s))return s;await sleep(15);}throw Error(label+' '+JSON.stringify(await snap()));}
async function load(query){await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&encounters=legacy&'+query});await waitFor(s=>s.loaded,'load');await evaluate("document.getElementById('start').click()");}
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code});};
async function capture(name){await evaluate("document.getElementById('pause').click()");await evaluate("document.getElementById('paused').hidden=true");await writeFile('CodexAsset/'+name+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));await evaluate("document.getElementById('resume').click()");}
try{
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await load('training=pickups');await waitFor(s=>s.time>.05,'pickup route');assert.ok((await snap()).pickupPlacements.some(p=>p.type==='coin'));assert.ok((await snap()).pickupPlacements.some(p=>p.type==='boost'));await capture('preview-pickups-coins');
 await waitFor(s=>s.pickups.coins===5,'five coins');assert.equal((await snap()).score,50);assert.equal((await snap()).combo||0,0);assert.equal(await evaluate("document.getElementById('coin-count').textContent"),'5');
 await waitFor(s=>s.pickups.boosts===1&&s.pickups.strength>.8,'boost active');let s=await snap();assert.ok(s.speed>s.baseSpeed);assert.equal(await evaluate("document.getElementById('boost-status').hidden"),false);await capture('preview-pickups-boost');
 await evaluate("document.getElementById('pause').click()");const frozen=await snap();await sleep(300);s=await snap();assert.equal(s.pickups.remaining,frozen.pickups.remaining);assert.equal(s.x,frozen.x);await evaluate("document.getElementById('resume').click()");
 await waitFor(s=>s.pickups.remaining===0&&s.pickups.strength===0,'boost expires',10000);assert.equal(await evaluate("document.getElementById('boost-status').hidden"),true);
 await load('training=pickups');assert.equal((await snap()).pickups.coins,0);assert.equal((await snap()).pickups.remaining,0);
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await load('training=pickups');await waitFor(s=>s.pickups.boosts===1,'portrait collection');await capture('preview-pickups-mobile');
 await load('seed=31');
 for(let i=0;i<700;i++){
  s=await snap();if(s.pickups?.boosts>0)break;assert.equal(s.state,'running');
  if(!s.intro){const e=s.officers?.actors.find(e=>e.phase==='windup');if(e&&e.x-s.x<140&&!s.slide&&s.y<=s.groundHeight+.1)await key('ArrowDown');else if(s.upcomingFace&&s.upcomingFace.x>s.x&&s.upcomingFace.x-s.x<s.speed*.2&&s.y<=s.groundHeight+.1)await key('ArrowUp');else if(s.next&&!s.vault&&(s.next.x-s.x)/s.speed<.27&&s.next.type==='vault')await key('KeyV');else if(s.next&&(s.next.x-s.x)/s.speed<.35&&s.next.type==='jump'&&s.y<=s.groundHeight+.1)await key('ArrowUp');else if(s.next&&(s.next.x-s.x)/s.speed<.2&&s.next.type==='slide'&&!s.slide)await key('ArrowDown');}
  await sleep(20);
 }
 s=await snap();assert.ok(s.pickups.boosts>0,'live game collection');
 const boxes=await evaluate("(()=>{const box=id=>{const r=document.getElementById(id).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}};return {coins:box('pickup-hud'),pursuit:box('pursuit')};})()");
 assert.ok(boxes.coins.x>=0&&boxes.coins.right<=390);assert.ok(boxes.coins.right<=boxes.pursuit.x||boxes.coins.bottom<=boxes.pursuit.y||boxes.coins.y>=boxes.pursuit.bottom,'pickup HUD overlaps pursuit');await capture('preview-pickups-live-mobile');
 await waitFor(s=>s.mode==='dead','results');s=await snap();assert.ok((await evaluate("document.getElementById('result-copy').textContent")).includes(s.pickups.coins+' coins'));
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('Pickups browser QA passed: visible coins/boost, count and score, faster movement, expiry, pause, reset, mobile collection and live HUD layout.');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id);}
