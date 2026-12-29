// The original heavy blade records a signed projected face width.
// Rotate that cross section about the grip-to-tip axis, keeping the
// original depth side consistent as a clip passes through edge-on.
function projectedFace(original,angle,d){
 if(!(angle%360))return original;
 const depth=Math.sqrt(Math.max(0,1-original*original))*side(d);
 const face=original*Math.cos(angle*D)-depth*Math.sin(angle*D);
 return Math.abs(face)<1e-8?0:clamp(face,-1,1);
}
// A one-cell, centred edge-on sprite uses the colours of the equipped
// artwork. Keep the guard distinct and do not rescale the sword's axis.
function thinSteel(layer,sideLit){
 const src=Parts[layer.id],{w,h,p:[cx,cy],v}=src;
 const thin=v.slice().fill(0);
 for(let x=0;x<w;x++){
   let peak=-Infinity,colour=0;
   for(let y=0;y<h;y++){
     const ink=v[y*w+x];if(!ink)continue;
     const weight=((ink>>16&255)*.28+(ink>>8&255)*.59+(ink&255)*.13)*(sideLit?1:-1);
     if(weight>peak){peak=weight;colour=ink}
   }
   if(!colour)continue;
   const guard=x<=cx+2&&x>=cx;
   const row=Math.min(h-1,Math.max(0,Math.floor(cy)));
   thin[row*w+x]=colour;
   if(guard)for(const offset of [-1,1]){
     const i=row+offset;if(i>=0&&i<h&&v[i*w+x])thin[i*w+x]=v[i*w+x];
   }
 }
 layer.pixels={...src,v:thin,p:[cx,Math.min(h-1,Math.max(0,Math.floor(cy)))+.5]};
 layer.sy=1;
}
function turnLightSteel(layer,cosine,sine){
 if(cosine<0){
   // Rotate and mirror together. The length axis stays fixed, while
   // the edge and spine move to opposite sides of it.
   layer.flip*=-1;layer.r+=180;
 }
 const width=Math.abs(cosine);
 if(width<.32)thinSteel(layer,sine>=0);
 else layer.sy*=.25+.75*width;
}
// The grip and its roll are already solved. Keep the unscaled wrist vector
// for IK and combo hand-off, and bend only the steel beyond the grip.
function bladeRig(layers,bones,pair,corr,manato,linked,edgeRoll){
 const blades=[];
 for(const edge of bones){
   if(edge[2]!=='edge')continue;
   const j=blades.length,[root,end]=edge;
   const layer=layers.find(l=>l.at===root&&['m_sabre','m_edgeOn','sabre','edgeOn','blade','steelTwin'].includes(l.id));
   const dx=end[0]-root[0],dy=end[1]-root[1];
   const phi=manato?Math.atan2(pair[j][3],pair[j][2]):Math.atan2(dy,dx);
   const c=Math.cos(phi),s=Math.sin(phi);
   const length=manato?layer.sx*24:Math.hypot(dx,dy);
   const scale=clamp(1+corr[14+2*j]/100,.4,1.8),bend=clamp(corr[15+2*j],-12,12);
   const roll=corr[18+j]||0,rollCos=Math.cos(roll*D),rollSin=Math.sin(roll*D);
   if(layer&&roll%360){
     if(!linked)turnLightSteel(layer,rollCos,rollSin);
     else if(layer.id==='m_edgeOn'&&rollSin<0){
       const src=Parts[layer.id];
       layer.pixels={...src,v:src.v.map(ink=>ink===0xb7bfca||ink===0x9aa8bf?0x525667:ink)};
     }
   }
   const flex=manato?layer.curve*layer.flip:0;
   const span=length*scale,delta=span-length;
   const tip=scale===1&&!bend?end:[end[0]+c*delta-s*bend,end[1]+s*delta+c*bend];
   const blade={root,tip,axis:[c,s],length,scale,bend,flex,roll,rollCos,rollSin,projection:linked?edgeRoll:rollCos};
   blades.push(blade);
   if(layer&&corr[2+5*j])layer.tunedAngle=true;
   if(layer&&(scale!==1||bend)){
     edge[1]=tip;
     const cells=(Parts[layer.id].w-Parts[layer.id].p[0])*layer.sx;
     // Do not scale the pommel, wrist, or guard along with the exposed blade.
     const hinge=Math.min(cells*.26,(manato?4:2)*layer.sx);
     layer.shape={hinge,stretch:(cells*scale-hinge)/Math.max(.001,cells-hinge),
       span:Math.max(.001,cells*scale),bend:bend*layer.flip,extra:Math.max(0,cells*(scale-1))+Math.abs(bend)};
   }
 }
 return blades
}

// All orientations, including the hand-drawn foreshortened daggers,
// use the edge bone's grip object. Identical coordinates are NOT enough
// to identify a weapon when the two hands cross.
function placeWeapons(layers,bones,blades,depth,manato,two){
 if(!depth)return;
 const haft=bones.find(b=>b[2]==='haft');
 for(const [j,blade] of blades.entries()){
   const mode=j?depth.off:depth.main;
   if(!mode||mode==='auto')continue;
   blade.depth=mode;
   const z=mode==='front'?11:mode==='behindHead'?9.68:0;
   const elbow=bones.find(b=>b[2]==='forearm'+(j+1))?.[0];
   const support=haft&&(!manato||two>=.42)&&bones.find(b=>b[2]==='forearm2')?.[0];
   for(const l of layers){
     // A near cuff must not remain painted across the face or torso
     // when its grip moves behind it. Leave the free hand alone.
     if(l.at===elbow||l.at===support){
       if(mode==='behindBody'||(mode==='behindHead'&&l.z>=10))l.z=z-.01;
       continue;
     }
     const held=l.at===blade.root||(!j&&(manato?
       l.id==='m_cord'||l.id==='m_grip':
       l.id==='armE'||l.id==='turnHand'||(l.id==='rearGrip'&&l.at===haft?.[1])));
     if(!held)continue;
     // Keep the fingers, guard, tassel and blade in their authored
     // relative order. Explicit placement replaces the automatic split
     // around the back of the head, including the shoulder-carry pose.
     l.z=z+l.z*.02;
     l.napeCut=null;
   }
 }
}
function bladeInkFront(blade,near){
 if(!blade?.depth)return near;
 return blade.depth==='front';
}
