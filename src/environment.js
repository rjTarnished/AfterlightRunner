// Twelve world units per metre. Scene identity changes on glass contact; entry-view owns the spatial reveal.
export const ENVIRONMENT_DISTANCE=12000;
const transit={id:'transit',name:'Blue Transit'};
const exchange={id:'exchange',name:'Exchange Interior',indoors:true};
const gardens={id:'gardens',name:'Lantern Rooftops'};
const districts=[transit,exchange,gardens,exchange];
export function environmentAt(x){
 const sector=Math.max(0,Math.floor((x+34)/ENVIRONMENT_DISTANCE));
 const district=districts[sector%districts.length],indoors=!!district.indoors,commercial=Number(indoors);
 return {...district,sector,commercial,indoorAmount:commercial,indoors};
}
export function onTransitConnector(x){
 const sector=Math.floor(x/ENVIRONMENT_DISTANCE);
 return sector>=districts.length&&sector%districts.length===0&&x-sector*ENVIRONMENT_DISTANCE<6000;
}
