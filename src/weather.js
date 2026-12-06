// Cosmetic randomness is isolated from course generation and physics.
export function createWeather(seed=171,forced=null){
 let rng=seed>>>0,time=0,wet=false,elapsed=0,intensity=forced==='rain'?1:0;
 const random=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/4294967296;};
 let duration=16+random()*12;
 return {update(dt,active=true){if(!active)return;time+=dt;if(forced){intensity=forced==='rain'?1:0;return;}elapsed+=dt;if(elapsed>=duration){elapsed-=duration;wet=!wet;duration=wet?18+random()*24:24+random()*30;}const target=wet?Math.min(1,elapsed/4,(duration-elapsed)/4):0;intensity+=(Math.max(0,target)-intensity)*(1-Math.exp(-dt*1.4));},snapshot:()=>({time,wet:intensity>.05,intensity,phase:forced==='rain'?'rain':forced==='clear'?'dry':wet?'rain':'dry',duration,elapsed})};
}
