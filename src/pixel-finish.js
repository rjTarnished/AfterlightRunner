import {Filter} from 'pixi.js';

// One rendering finish for every heroine pose. Source artwork and pose geometry stay intact.
export const CHARACTER_PIXEL_STEP=1.5;
export const CHARACTER_PALETTE=[
 0x10121f,0x202033,0x323147,0x49425b,0x6d597d,
 0x07343d,0x0f5963,0x16828b,0x3faeb4,
 0x8f6358,0xc7997f,0xf1cda4,
 0x171e2c,0x293349,0x46526a,
 0x1b1a25,0x302c38,0x504953,
 0x0b424a,0x246d76,0x6c9fa5,0xd9e5dd,
 0x8b3948,0xd35c63,
 0x132639,0x27445c,0x466a83,
 0x1f91b0,0x5bdbdf,
 0x772d56,0xe7428b,0xa6b2c0,
];
const vertex=`
precision highp float;
in vec2 aPosition;out vec2 vTextureCoord;
uniform vec4 uInputSize;uniform vec4 uOutputFrame;uniform vec4 uOutputTexture;
void main(){vec2 p=aPosition*uOutputFrame.zw+uOutputFrame.xy;
 p.x=p.x*2.0/uOutputTexture.x-1.0;p.y=p.y*(2.0*uOutputTexture.z/uOutputTexture.y)-uOutputTexture.z;
 gl_Position=vec4(p,0.0,1.0);vTextureCoord=aPosition*uOutputFrame.zw*uInputSize.zw;}
`;
const palette=CHARACTER_PALETTE.map(c=>`vec3(${[(c>>16)&255,(c>>8)&255,c&255].map(v=>(v/255).toFixed(6)).join(',')})`);
const paletteChecks=palette.map(c=>`{vec3 candidate=${c};vec3 d=color-candidate;float cost=dot(d*d,vec3(.30,.52,.18));if(cost<best){best=cost;chosen=candidate;}}`).join('\n');
const fragment=`
precision highp float;
in vec2 vTextureCoord;out vec4 finalColor;
uniform sampler2D uTexture;uniform vec4 uInputSize;uniform vec4 uInputClamp;uniform vec4 uOutputFrame;
uniform vec2 uPixelOrigin;uniform float uPixelStep;

float coverage(vec2 uv){if(any(lessThan(uv,uInputClamp.xy))||any(greaterThan(uv,uInputClamp.zw)))return 0.0;return texture(uTexture,uv).a;}
void main(){
 vec2 screen=vTextureCoord*uInputSize.xy+uOutputFrame.xy;
 vec2 cell=floor((screen-uPixelOrigin)/uPixelStep)+vec2(.5);
 vec2 uv=(uPixelOrigin+cell*uPixelStep-uOutputFrame.xy)*uInputSize.zw;
 if(any(lessThan(uv,uInputClamp.xy))||any(greaterThan(uv,uInputClamp.zw))){finalColor=vec4(0.0);return;}
 vec4 source=texture(uTexture,uv);
 if(source.a<.6){finalColor=vec4(0.0);return;}
 vec3 color=source.rgb/max(source.a,.001),chosen=${palette[0]};float best=1000.0;
 ${paletteChecks}
 vec2 stepUv=vec2(uPixelStep)*uInputSize.zw;
 float rim=min(min(coverage(uv+vec2(stepUv.x,0.0)),coverage(uv-vec2(stepUv.x,0.0))),min(coverage(uv+vec2(0.0,stepUv.y)),coverage(uv-vec2(0.0,stepUv.y))));
 if(rim<.6)chosen=${palette[0]};
 finalColor=vec4(chosen,1.0);
}
`;
export function createPixelFinish(){
 const filter=Filter.from({gl:{vertex,fragment,name:'afterlight-character-pixel-finish'},padding:4,antialias:false,resolution:1,
  resources:{pixelUniforms:{uPixelOrigin:{value:new Float32Array(2),type:'vec2<f32>'},uPixelStep:{value:CHARACTER_PIXEL_STEP,type:'f32'}}}});
 return {filter,update({x,y,scale=1}){
  const u=filter.resources.pixelUniforms.uniforms;u.uPixelOrigin[0]=x;u.uPixelOrigin[1]=y;u.uPixelStep=Math.max(.5,CHARACTER_PIXEL_STEP*scale);
 },snapshot:()=>({pixelStep:CHARACTER_PIXEL_STEP,colors:CHARACTER_PALETTE.length,hardAlpha:true,outline:true})};
}
