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
async function readyOfficer(){return waitFor(s=>s.officers?.actors.some(e=>e.phase==='windup'&&e.x-s.x<140)&&!s.slide&&s.time>=s.slideReadyAt,'officer response');}
async function swipeDown(){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:120,y:350}]});await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:120,y:470}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
try{
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await load('seed=31');await waitFor(s=>s.intro?.shots===1&&s.intro.elapsed-s.intro.lastShot>.08&&s.intro.elapsed-s.intro.lastShot<.22,'first drone projectile');let duel=await snap();assert.equal(duel.animation,'slide');assert.equal(duel.actorFacing,'right');assert.equal(duel.droneSquad.facing,'left');assert.ok(duel.droneSquad.screenX>duel.actorX);assert.ok(duel.droneSquad.projectiles.length>0);await capture('preview-drone-opening-duck');
 await waitFor(s=>s.intro?.shots===2&&s.intro.elapsed-s.intro.lastShot>.08,'second drone projectile');assert.equal((await snap()).animation,'jump');await capture('preview-drone-opening-hop');
 await waitFor(s=>s.intro?.shots===3&&s.intro.elapsed-s.intro.lastShot>.08,'third drone projectile');assert.equal((await snap()).animation,'dodgeRoll');await capture('preview-drone-opening-dodge');
 await waitFor(s=>!s.intro,'run handoff');assert.equal((await snap()).state,'running');
 let previous=await snap();for(let i=0;i<12;i++){await sleep(20);const s=await snap();assert.ok(Math.abs(s.droneSquad.screenX-previous.droneSquad.screenX)<=180*(s.time-previous.time+.06)+1);previous=s;}
 await load('training=officer');await waitFor(s=>s.officerPlacements.some(e=>e.phase==='arriving'&&e.entry<.65&&e.entry>.25),'nearby arrival');await capture('preview-officer-entry-near');
 for(const mobile of [false,true]){
 await send('Emulation.setDeviceMetricsOverride',{width:mobile?390:1280,height:mobile?844:720,deviceScaleFactor:1,mobile});await load('training=pressure');
 await waitFor(s=>s.officerPlacements.some(e=>e.phase==='arriving'&&e.entry>0),'visible arrival');const arrival=(await snap()).officerPlacements.find(e=>e.phase==='arriving');assert.equal(arrival.rootY,arrival.baseY);await capture(mobile?'preview-officer-entry-mobile':'preview-officer-entry');
 await waitFor(s=>s.next&&(s.next.x-s.x)/s.speed<.2,'slide barrier');if(mobile)await swipeDown();else await key('ArrowDown');await waitFor(s=>s.cleared===1,'barrier clear');
 await readyOfficer();if(mobile)await swipeDown();else await key('ArrowDown');await waitFor(s=>s.officers.knockdowns===1,'first officer');await capture(mobile?'preview-pressure-chain-mobile':'preview-pressure-chain');
 await readyOfficer();if(mobile)await swipeDown();else await key('ArrowDown');await waitFor(s=>s.officers.knockdowns===2,'second officer');assert.equal((await snap()).state,'running');
 }
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('Opening/pressure QA passed: three shot/dodge poses, smooth drone handoff, visible officer entry, slide-to-two-officer chain on keyboard and portrait touch.');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id);}
