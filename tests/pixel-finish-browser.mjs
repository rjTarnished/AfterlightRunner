import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:'+(process.env.CHROME_DEBUG_PORT||9224),target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pending=new Map(),errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))errors.push(m.params.args.map(a=>a.value||a.description));};
const send=(method,params={})=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(method+' timeout')),15000);pending.set(++id,m=>{clearTimeout(timer);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);});ws.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};const sleep=ms=>new Promise(r=>setTimeout(r,ms)),snap=()=>evaluate('window.runnerSnapshot?.()');
async function waitFor(fn,label,ms=9000){for(let t=0;t<ms;t+=15){const s=await snap();if(s&&fn(s))return s;await sleep(15);}throw Error(label+' '+JSON.stringify(await snap()));}
async function load(query){await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&'+query});await waitFor(s=>s.loaded,'load');await evaluate("document.getElementById('start').click()");}
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code});};
async function capture(name){await evaluate("document.getElementById('pause').click()");await evaluate("document.getElementById('paused').hidden=true");await writeFile('CodexAsset/'+name+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));await evaluate("document.getElementById('resume').click()");}
function balconies(s){assert.ok(s.cityLife.visible<=4);for(const p of s.cityLife.groundedResidents)assert.ok(Math.abs(p.soleY-p.floorY)<.001,JSON.stringify(p));assert.deepEqual(s.city.carFacing,['left','left']);}
function feetMatch(s){assert.ok(s.trail.feet.length>0);for(const a of s.trail.feet)assert.ok(s.poseFeet.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<.01),JSON.stringify(s.trail));}
try{
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:620,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'http://127.0.0.1:3000/.browser-test/pixel-finish-preview.html'});let ready=false;
 for(let i=0;i<200;i++){if(await evaluate('window.previewReady')){ready=true;break;}if(errors.length)throw Error(JSON.stringify(errors));await sleep(25);}assert.ok(ready);
 const metrics=await evaluate('window.finishMetrics');assert.equal(metrics.length,6);for(const p of metrics){assert.ok(p.opaque>1000,p.name+' must render visibly');assert.equal(p.fractional,0,p.name+' must have hard alpha edges');assert.ok(p.colors>10&&p.colors<=32,p.name+' must use common palette');}
 await writeFile('CodexAsset/preview-pixel-finish-comparison.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await load('practice=1');await waitFor(s=>s.time>.1,'render');assert.deepEqual((await snap()).pixelFinish,{pixelStep:1.5,colors:32,hardAlpha:true,outline:true});await capture('preview-pixel-finish-run');
 await load('practice=1&pixelFinish=off');await waitFor(s=>s.time>.1,'source comparison');assert.equal((await snap()).pixelFinish,null);assert.equal((await snap()).runFrameCount,6);
 await load('training=vault');await waitFor(s=>s.roll?.t>.35,'failed roll');assert.equal((await snap()).pixelFinish.colors,32);await capture('preview-pixel-finish-box-roll');await waitFor(s=>!s.roll&&s.x>600,'roll recovered');assert.equal((await snap()).state,'running');
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('Pixel finish QA passed: six visible pose families, shared <=32 colors, hard alpha, no shader errors, default/comparison toggle, six original run frames, failed roll recovery.');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id);}
