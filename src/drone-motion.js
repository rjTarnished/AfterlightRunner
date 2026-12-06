// Exponential following with bounded travel prevents rewards, scan exits and roof changes snapping.
export function followDrone(view,target,dt){
 if(!view)return {...target};
 const step=(a,b,speed)=>a+Math.max(-speed*dt,Math.min(speed*dt,(b-a)*(1-Math.exp(-dt*5))));
 return {x:step(view.x,target.x,180),y:step(view.y,target.y,200)};
}
