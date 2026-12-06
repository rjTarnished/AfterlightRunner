export function drawReferenceAtmosphere(g,{w,ground,time,rain=0}){
 g.clear();
 // Mist and colored light pools, behind the playable plane, inspired by the
 // supplied atmosphere reference without copying its diner or signage.
 for(let i=0;i<18;i++){const t=i/17,y=ground*(.25+t*.8);g.rect(0,y,w,ground*.06).fill({color:0x6bafb9,alpha:(.007+.012*rain)*t});}
 for(const [f,col] of [[.17,0xe46eab],[.65,0x4ea2ba],[.88,0xe4a86a]])for(let ring=3;ring>0;ring--)g.ellipse(w*f+Math.sin(time*.065+f*8)*15,ground*.77,w*(.055+ring*.028),ground*(.04+ring*.02)).fill({color:col,alpha:.008+.003*rain});
}
