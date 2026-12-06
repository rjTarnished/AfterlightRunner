import {writeFile} from 'node:fs/promises';
const debugPort=process.env.CHROME_DEBUG_PORT||'9222';
const target=await(await fetch('http://127.0.0.1:'+debugPort+'/json/new?http://localhost:3000/',{method:'PUT'})).json();
const socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>socket.onopen=r);let id=0;const pending=new Map(),errors=[];
socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m.result);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);};
const send=(method,params={})=>new Promise((r,reject)=>{const timer=setTimeout(()=>reject(Error('CDP timeout: '+method)),15000);pending.set(++id,value=>{clearTimeout(timer);r(value);});socket.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>(await send('Runtime.evaluate',{expression,returnByValue:true})).result?.value;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code==='Space'?' ':code});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code==='Space'?' ':code});};
try{
await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&tutorials=off'});for(let i=0;i<150;i++){if(await evaluate('!!window.runnerSnapshot'))break;await sleep(100);}
if(!await evaluate('!!window.runnerSnapshot'))throw Error('Game failed to load');
await evaluate("document.getElementById('start').click()");
for(let i=0;i<650;i++){const s=await evaluate('runnerSnapshot()');if(s.mode==='dead')throw Error('Run ended '+JSON.stringify(s));if(s.cleared>=3)break;const o=s.next;if(o){const eta=(o.x-s.x)/s.speed;if(o.type==='vault'&&eta<.27&&s.action!=='vault')await key('ArrowRight');if(o.type==='jump'&&eta<.35&&s.y===0)await key('Space');if(o.type==='slide'&&eta<.2&&s.action!=='slide')await key('ArrowDown');}await sleep(20);}
const s=await evaluate('runnerSnapshot()');if(s.cleared<3)throw Error('Did not clear introduction '+JSON.stringify(s));console.log('Three real obstacles cleared:',JSON.stringify(s));
await key('KeyP');const x=await evaluate('runnerSnapshot().x');await sleep(200);if(x!==await evaluate('runnerSnapshot().x'))throw Error('Pause moved simulation');
await writeFile('sprite-test-runner-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await send('Emulation.setTouchEmulationEnabled',{enabled:true});await evaluate("document.getElementById('restart').click()");
await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:150,y:400}]});await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:150,y:330}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(100);
if(await evaluate('runnerSnapshot().y')<=0)throw Error('Swipe failed');
await writeFile('sprite-test-runner-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&tutorials=off&practice=1'});
for(let i=0;i<150;i++){if(await evaluate('!!window.runnerSnapshot && runnerSnapshot().practice'))break;await sleep(100);}
await evaluate("document.getElementById('start').click()");
const firstFrame=await evaluate('runnerSnapshot().runFrame');await sleep(130);
if(firstFrame===await evaluate('runnerSnapshot().runFrame'))throw Error('Run animation did not advance');
await key('KeyP');const pausedFrame=await evaluate('runnerSnapshot().runFrame');await sleep(130);
if(pausedFrame!==await evaluate('runnerSnapshot().runFrame'))throw Error('Paused run animation advanced');
await key('KeyP');await sleep(100);
if(await evaluate('runnerSnapshot().next!==undefined'))throw Error('Practice spawned obstacles');
await writeFile('sprite-test-model-run-preview.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
console.log('New character animation advances, freezes on pause, and loads in obstacle-free preview.');
await key('Space');await sleep(100);
if(await evaluate('runnerSnapshot().animation')!=='jump')throw Error('Jump clip did not play');
for(let i=0;i<120;i++){if(await evaluate('runnerSnapshot().animation')==='land')break;await sleep(15);}
if(await evaluate('runnerSnapshot().animation')!=='land')throw Error('Landing clip did not play');
await sleep(250);await key('ArrowDown');await sleep(200);
if(await evaluate('runnerSnapshot().animation')!=='slide')throw Error('Slide clip did not play');
for(let i=0;i<120;i++){if(await evaluate('runnerSnapshot().animation')==='recover')break;await sleep(15);}
if(await evaluate('runnerSnapshot().animation')!=='recover')throw Error('Recovery clip did not play');
await sleep(300);
if(await evaluate('runnerSnapshot().animation')!=='run')throw Error('Recovery did not return to run');
console.log('Jump, land, slide, recovery and return-to-run clips verified.');
await key('KeyR');await key('Space');await sleep(180);
await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:150,y:330}]});
await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:150,y:400}]});
await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
const diveStart=await evaluate('runnerSnapshot()');
if(!diveStart.diving||diveStart.y<=0||diveStart.vy<=-600)throw Error('Air slide snapped or did not trigger: '+JSON.stringify(diveStart));
for(let i=0;i<120;i++){const state=await evaluate('runnerSnapshot()');if(state.y===0)break;await key('ArrowDown');await sleep(15);}
const touchdown=await evaluate('runnerSnapshot()');
if(touchdown.animation!=='slide'||touchdown.slide<.6)throw Error('Touchdown did not begin a full slide: '+JSON.stringify(touchdown));
for(let i=0;i<15;i++){await key('ArrowDown');await sleep(25);}
const spammed=await evaluate('runnerSnapshot()');
if(spammed.slide>=touchdown.slide-.25)throw Error('Slide spam reset duration');
for(let i=0;i<100;i++){if((await evaluate('runnerSnapshot()')).slide===0)break;await sleep(10);}
await key('ArrowDown');
if((await evaluate('runnerSnapshot()')).slide!==0)throw Error('Slide restarted during recovery');
await sleep(300);await key('ArrowDown');await sleep(100);
if((await evaluate('runnerSnapshot()')).slide<=0)throw Error('Slide did not unlock after recovery');
console.log('Mobile air drop ? full slide, spam rejection, recovery lockout and rearming verified.');
await key('KeyP');await writeFile('sprite-test-model-slide.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
if(errors.length)throw Error(JSON.stringify(errors));console.log('Browser QA passed: assets, vault, jump, slide, pause, mobile swipe, screenshots.');
}finally{socket.close();await fetch('http://127.0.0.1:'+debugPort+'/json/close/'+target.id);}



