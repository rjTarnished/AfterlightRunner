import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:'+(process.env.CHROME_DEBUG_PORT||9224),target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pending=new Map(),errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);};
const send=(method,params={})=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(method+' timeout')),15000);pending.set(++id,m=>{clearTimeout(timer);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);});ws.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),snap=()=>evaluate('window.runnerSnapshot?.()');
async function waitFor(fn,label,ms=9000){for(let t=0;t<ms;t+=15){const s=await snap();if(s&&fn(s))return s;await sleep(15);}throw Error(label+' '+JSON.stringify(await snap()));}
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code});};
async function menuFits(){const bounds=await evaluate("(()=>{const r=document.getElementById('start').getBoundingClientRect();return {top:r.top,bottom:r.bottom,right:r.right,left:r.left,h:innerHeight,w:innerWidth}})()");assert.ok(bounds.top>=0&&bounds.bottom<=bounds.h&&bounds.left>=0&&bounds.right<=bounds.w,JSON.stringify(bounds));}
async function load(query){await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&'+query});await waitFor(s=>s.loaded,'load');await menuFits();await evaluate("document.getElementById('start').click()");}
async function capture(name){await evaluate("document.getElementById('pause').click()");await evaluate("document.getElementById('paused').hidden=true");await writeFile('CodexAsset/'+name+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));await evaluate("document.getElementById('resume').click()");}
try{
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await load('practice=1&weather=rain');await sleep(400);let s=await snap();assert.equal(s.droneHeight,52);assert.ok(s.cityLife.visible>0);assert.deepEqual(s.cityLife.activities,['smoke','water','watch']);assert.equal(s.cityLife.weather.intensity,1);
 await key('Space');await sleep(130);assert.equal((await snap()).trail.newestKind,'air');await capture('preview-purple-jump-rain');
 await evaluate("document.getElementById('pause').click()");const before=await snap();await sleep(200);const paused=await snap();assert.equal(paused.cityLife.time,before.cityLife.time);assert.equal(paused.cityLife.weather.time,before.cityLife.weather.time);assert.deepEqual(paused.trail,before.trail);await evaluate("document.getElementById('resume').click()");
 await sleep(900);await key('ArrowDown');await sleep(130);assert.equal((await snap()).trail.newestKind,'slide');await capture('preview-purple-slide');
 await load('training=drop&weather=rain');await key('ArrowDown');await waitFor(s=>!!s.flowRoll,'flow landing');assert.equal((await snap()).animation,'landingRoll');assert.ok((await snap()).speed>=330);await capture('preview-flow-landing-roll');await waitFor(s=>!s.flowRoll&&s.action==='run','flow recovery');
 await load('training=vault&weather=clear');await waitFor(s=>s.next.x-s.x<110,'first box');await key('ArrowRight');await waitFor(s=>s.vault?.style==='hop','hop');await waitFor(s=>s.cleared===1,'hop clear');assert.equal((await snap()).score,170);
 await waitFor(s=>s.next.x-s.x<110,'second box');await key('ArrowRight');await waitFor(s=>s.vault?.style==='hand'&&s.vault.t>.42,'hand vault');assert.equal((await snap()).animation,'handVault');await capture('preview-hand-vault');await waitFor(s=>s.cleared===2,'hand clear');assert.equal((await snap()).state,'running');
 await load('practice=1&motion=fluid-trial&weather=rain');s=await snap();assert.equal(s.motion,'original');assert.equal(s.runFrameCount,6);assert.equal(await evaluate("!!document.getElementById('fluid-motion')"),false);const seen=new Set();for(let i=0;i<28;i++){seen.add((await snap()).runFrame);await sleep(35);}assert.equal(seen.size,6);
 await key('Space');await sleep(100);s=await snap();assert.equal(s.animation,'jump');assert.equal(s.animationFrames,6);await capture('preview-original-restored');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(300);await capture('preview-city-life-mobile');
 await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&practice=1'});await waitFor(s=>s.loaded,'mobile menu');await menuFits();await writeFile('CodexAsset/preview-city-menu-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});await sleep(150);await menuFits();
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('City/flow QA passed: residents/rain, jump-foot and slide trails, pause, slide-off landing roll, hop + hand vault and rewards, retired trial URL restores six-frame run/jump, desktop/mobile.');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id);}
