// Late hazard scheduling must not invalidate an already offered pickup route.
export function pickupRouteReserved(run,x,width=0,kinds=null){
 const s=run.pickups;if(s&&s.plannedArc===s.nextArc&&(!kinds||kinds.includes('arc'))&&x+width>s.nextArc-300&&x<s.nextArc+560)return true;
 if(s&&s.plannedBoost===s.nextBoost&&(!kinds||kinds.includes('boost'))&&x+width>s.nextBoost-320&&x<s.nextBoost+370)return true;
 return (run.pickups?.routes||[]).some(r=>(!kinds||kinds.includes(r.kind))&&x+width>r.start&&x<r.end);
}
