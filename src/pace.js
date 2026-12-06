import {environmentAt} from './environment.js';
export const SPEED=380;
export const MAX_SPEED=650;
export const BOOST_MULTIPLIER=1.18;
export const BOOST_CAP=MAX_SPEED*BOOST_MULTIPLIER;
// Use the same glass-contact boundary as the visible scene change.
export const sceneSpeedMultiplier=x=>{
 const changes=environmentAt(Math.max(0,x)).sector;
 return 1.1**Math.min(changes,2)*1.15**Math.min(20,Math.max(0,changes-2));
};
// Density still builds gradually between the discrete scene speed increases.
export const difficultyAt=x=>Math.min(1,Math.max(0,x)/36000);
export const speedAt=(x,baseSpeed=SPEED)=>Math.min(MAX_SPEED,baseSpeed*sceneSpeedMultiplier(x));
export const recoveryScaleAt=x=>Math.max(1,speedAt(x)*BOOST_MULTIPLIER/480);
// Tighten encounter gaps independently of speed; action recovery floors still apply.
export const densityAt=x=>1-.15*difficultyAt(x);
export const courseSpacingAt=()=>330;
