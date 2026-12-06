import {Container,Sprite,Texture,Rectangle} from 'pixi.js';
const wrap=(value,span)=>((value%span)+span)%span;
export function trimSceneryTexture(texture){
 const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;
 const context=c.getContext('2d',{willReadFrequently:true});context.drawImage(texture.source.resource,0,0);
 const rgba=context.getImageData(0,0,c.width,c.height).data;let left=c.width,right=0,top=c.height,bottom=0;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(rgba[(y*c.width+x)*4+3]>18){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 if(left>right)throw Error('Scenery asset is empty');
 return new Texture({source:texture.source,frame:new Rectangle(left,top,right-left+1,bottom-top+1)});
}
// Original generated props replace the previous procedural traffic. Their only
// movement comes from camera parallax: no flight paths, bobbing, pulses or scans.
export function createReferenceScenery(textures){
 const layer=new Container();
 const specs=[
  {kind:'ad',x:.68,y:.48,height:150,depth:.22,alpha:.88},
  {kind:'ad',x:.2,y:.35,height:110,depth:.22,alpha:.7},
  {kind:'car',x:.31,y:.23,width:100,depth:.16,alpha:.7,flip:true},
  {kind:'car',x:.83,y:.37,width:76,depth:.13,alpha:.5,flip:true},
  {kind:'drone',x:.64,y:.52,width:37,depth:.20,alpha:.65},
  {kind:'drone',x:.12,y:.4,width:25,depth:.17,alpha:.48}
 ];
 const props=specs.map(spec=>{const sprite=new Sprite(textures[spec.kind]);sprite.anchor.set(.5);sprite.alpha=spec.alpha;const size=spec.width?spec.width/sprite.texture.width:spec.height/sprite.texture.height;sprite.scale.set(spec.flip?-size:size,size);layer.addChild(sprite);return {sprite,spec};});
 let lastScroll=0;
 return {layer,update(_dt,{w,ground,scroll,pixel}){
  lastScroll=scroll;
  for(const {sprite,spec} of props){const x=wrap(w*spec.x-scroll*spec.depth+180,w+360)-180,y=ground*spec.y;sprite.position.set(pixel?Math.round(x):x,pixel?Math.round(y):y);}
 },snapshot:()=>({time:0,cars:2,drones:2,holograms:2,lights:0,independentMotion:false,generatedProps:true,referencesLoadedAtRuntime:false,scroll:lastScroll,carFacing:props.filter(p=>p.spec.kind==='car').map(p=>p.spec.flip?'left':'right'),carPositions:props.filter(p=>p.spec.kind==='car').map(p=>[p.sprite.x,p.sprite.y]),hologramPositions:props.filter(p=>p.spec.kind==='ad').map(p=>[p.sprite.x,p.sprite.y,p.sprite.alpha])})};
}
