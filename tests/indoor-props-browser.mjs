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
try{
 await send('Runtime.enable');await send('Page.enable');
 for(const [width,height,mobile] of [[1280,720,false],[390,844,true]]){
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 await load('training=indoor');await waitFor(s=>s.time>.2,'indoor');
 let s=await snap();assert.equal(s.indoorScene.matchedProps,true);assert.equal(s.indoorScene.referenceProps,true);
 for(const f of s.indoorScene.fixtures){assert.equal(f.soleY,f.floorY);if(['door','storage','vents','service'].includes(f.kind)){assert.equal(f.textured,true);assert.ok(f.width<330);}}
 await capture(mobile?'preview-indoor-props-v3-mobile':'preview-indoor-props-v3');
 }
 const variants=await evaluate(`(async()=>{const {Assets}=await import('pixi.js');const {createIndoorDistrict}=await import('./src/indoor-scene.js');const textures=await Promise.all(['indoor-lab-back-v2.png','indoor-lab-mid-v2.png','indoor-lab-props-v3.png','runner-props-v1.png'].map(f=>Assets.load('CodexAsset/'+f)));const district=createIndoorDistrict(textures),out=[];for(const cameraHeight of [0,110])for(let n=0;n<11;n++){district.update({w:1280,h:720,ground:520,scroll:390*n/.22,amount:1,cameraHeight});out.push(...district.snapshot().fixtures.filter(f=>f.textured));}district.layer.destroy({children:true});return out;})()`);
 for(const kind of ['door','storage','vents','service'])assert.ok(variants.some(f=>f.kind===kind),kind);
 for(const f of variants){assert.equal(f.soleY,f.floorY);assert.ok(f.width<330);}
 const alpha=await evaluate(`(async()=>{const im=new Image();im.src='CodexAsset/indoor-lab-props-v3.png';await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let clear=0;for(let i=3;i<d.length;i+=4)if(d[i]===0)clear++;return {width:im.width,height:im.height,clearFraction:clear/(c.width*c.height)};})()`);assert.ok(alpha.clearFraction>.25,JSON.stringify(alpha));console.log(JSON.stringify(alpha));
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('Indoor props desktop/portrait grounded and visible; no runtime errors.');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id);}
