import {Texture,Rectangle} from 'pixi.js';
// Read alpha bounds once; texture views preserve all original atlas pixels.
export function propFrames(texture,columns=4,rows=1,columnStops=null){
 texture.source.scaleMode='nearest';
 const canvas=document.createElement('canvas');canvas.width=texture.width;canvas.height=texture.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);
 const {data}=ctx.getImageData(0,0,canvas.width,canvas.height),frames=[];
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  const left=Math.floor((columnStops?.[col]??col/columns)*canvas.width),right=Math.floor((columnStops?.[col+1]??(col+1)/columns)*canvas.width),top=Math.floor(row*canvas.height/rows),bottom=Math.floor((row+1)*canvas.height/rows);
  let x0=right,y0=bottom,x1=left-1,y1=top-1;
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)if(data[(y*canvas.width+x)*4+3]>32){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  if(x1<x0||y1<y0)throw Error(`Empty prop atlas cell ${col},${row}`);
  frames.push(new Texture({source:texture.source,frame:new Rectangle(x0,y0,x1-x0+1,y1-y0+1)}));
 }
 return frames;
}

// Reviewed gutters of runner-props-v1; equal cuts include the gantry in the cabinet crop.
export const runnerPropFrames=texture=>propFrames(texture,3,2,[0,.32,.63,1]);

// Scene lighting for the new neutral-material props; retain bright action accents.
export const PROP_LIGHTING={outdoor:0xa4b0e4,indoor:0x99b8c6};
