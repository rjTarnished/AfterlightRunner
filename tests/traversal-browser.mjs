import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:'+(process.env.CHROME_DEBUG_PORT||9224),target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pending=new Map(),errors=[],requested=new Set();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);if(m.method==='Network.requestWillBeSent')requested.add(m.params.request.url);};
const send=(method,params={})=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(method+' timeout')),15000);pending.set(++id,m=>{clearTimeout(timer);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);});ws.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const snap=()=>evaluate('window.runnerSnapshot?.()');
async function waitFor(fn,label,ms=10000){for(let t=0;t<ms;t+=20){const s=await snap();if(s&&fn(s))return s;await sleep(20);}throw Error(label+' '+JSON.stringify(await snap()));}
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code});};
async function load(query){await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&encounters=legacy&'+query});await waitFor(s=>s.loaded,'load');await evaluate("document.getElementById('start').click()");}
async function capture(name){await evaluate("document.getElementById('pause').click()");const before=await snap();await sleep(100);const after=await snap();assert.equal(after.pursuit?.gap,before.pursuit?.gap);assert.equal(after.traversal?.t,before.traversal?.t);await evaluate("document.getElementById('paused').hidden=true");await writeFile('CodexAsset/'+name+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));await evaluate("document.getElementById('resume').click()");}
try{
 await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await load('training=ledge');assert.equal((await snap()).terrain,true);assert.ok((await snap()).pursuit);
 await waitFor(s=>s.upcomingFace.x-s.x<55,'ledge approach');await key('Space');await waitFor(s=>['hang','climb'].includes(s.traversal?.kind),'grab or high mantle');assert.ok(['hang','climb'].includes((await snap()).animation));await capture('preview-ledge-grab');
 await waitFor(s=>s.traversal?.kind==='climb'&&s.traversal.t>.3,'climb');assert.equal((await snap()).animation,'climb');await capture('preview-ledge-climb');
 await waitFor(s=>s.groundHeight===108&&!s.traversal,'on roof');assert.equal((await snap()).y,108);await capture('preview-raised-roof');
 await load('training=wall');await waitFor(s=>s.upcomingFace.x-s.x<80,'wall approach');await key('Space');await waitFor(s=>s.traversal?.kind==='wall','wall contact');assert.equal((await snap()).animation,'wall');await capture('preview-wall-contact');
 await key('Space');await waitFor(s=>s.traversal?.kind==='wallJump'&&s.traversal.t>.3,'kick');assert.equal((await snap()).animation,'wallJump');await capture('preview-wall-kick');
 await waitFor(s=>s.traversal?.kind==='climb'&&s.traversal.t>.35,'wall climb');await capture('preview-wall-climb');
 await waitFor(s=>s.groundHeight===285&&!s.traversal,'high roof');assert.equal((await snap()).state,'running');assert.ok((await snap()).pursuit.gap>30);
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(300);await capture('preview-rooftops-mobile');
 // Missing the fast route now climbs slowly instead of looping run into the wall.
 await load('training=slowclimb');await waitFor(s=>s.traversal?.kind==='slowClimb','slow climb');assert.equal((await snap()).animation,'slowClimb');await capture('preview-slow-climb');await waitFor(s=>!s.traversal&&s.y===285,'slow climb top');assert.equal((await snap()).state,'running');
 const cached=await evaluate("(async()=>{const {Assets}=await import('/node_modules/pixi.js/dist/pixi.mjs');return ['CodexAsset/pursuer-drone-v2.png','CodexAsset/traversal-actions-v1.png'].map(k=>Assets.cache.has(k))})()");assert.deepEqual(cached,[true,true]);assert.ok(![...requested].some(s=>s.includes('REFERENCE!')));
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('Traversal browser QA passed: real-input ledge grab/climb, wall contact/kick/climb, elevated landing, pause freezes chase/traversal, drone capture/results, desktop/mobile, no runtime errors.');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id);}
