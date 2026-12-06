import {densityAt,recoveryScaleAt} from './pace.js';
// Distance-based pacing and independent seeded streams keep scheduling reproducible.
export function rhythmAt(x){return ['breather','flow','pressure','release'][Math.floor(Math.max(0,x)/3000)%4];}
export function encounterRandom(seed,index,stream=0){
 let n=((seed??17)^Math.imul(index+1,0x9e3779b1)^Math.imul(stream+1,0x85ebca6b))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296;
}
export function obstacleInterval(x,roll){
 const [min,spread]={breather:[1.95,.3],flow:[1.7,.25],pressure:[1.6,.2],release:[1.85,.25]}[rhythmAt(x)];
 return min+roll*spread;
}
export function enemyInterval(kind,x,sequence,seed){
 const phase=rhythmAt(x),roll=encounterRandom(seed,sequence,kind==='officer'?1:2);
 const [min,spread]=kind==='officer'?(phase==='pressure'?[950,300]:phase==='breather'?[1300,350]:[1100,350]):(phase==='pressure'?[2100,550]:phase==='breather'?[2900,700]:[2400,650]);
 return min+roll*spread;
}

// Weighted choices remember recent actual placements, rather than looping action lists.
export function obstacleChoice(seed,index,recent=[]){
 const types=['vault','jump','slide'];
 const weights=types.map(type=>{
  const tail=recent.slice(-4),count=tail.filter(t=>t===type).length;
  if(tail.at(-1)===type&&tail.at(-2)===type)return 0;
  return Math.max(.25,1.5-count*.35)*(tail.at(-1)===type?.75:1);
 });
 let roll=encounterRandom(seed,index,3)*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<types.length;i++){roll-=weights[i];if(roll<0)return types[i];}
 return 'slide';
}
export const obstacleMinimumPitch=(previous,next,x=0)=>(previous==='slide'?600:previous==='jump'&&next==='slide'?580:previous==='jump'?490:450)*recoveryScaleAt(x);
export function obstaclePitch(seed,index,x,spacingSpeed,previous,next){
 const roll=encounterRandom(seed,index,4),jitter=encounterRandom(seed,index,5);
 const beat=roll<.5?.72:roll<.9?1:1.22;
 const minimum=obstacleMinimumPitch(previous,next,x);
 return Math.max(minimum,spacingSpeed*obstacleInterval(x,jitter)*beat*densityAt(x));
}
