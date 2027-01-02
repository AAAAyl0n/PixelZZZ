// Limestone worn by the stream. Each profile gives the eight corners of
// the stone, three points along the upper ledge and a patch of lichen.
const StreamRocks=(()=>{
 const S=StreamArt.step,cache=[];
 const profiles=[
   [[0,4],[2,2],[6,0],[10,1],[12,4],[11,6],[5,7],[1,6], [2,4],[6,5],[10,3],[4,2]],
   [[0,5],[3,1],[10,0],[14,2],[15,5],[12,8],[5,8],[1,7], [2,4],[8,6],[13,4],[10,2]],
   [[0,6],[1,3],[5,0],[12,1],[17,5],[15,8],[10,10],[2,9], [3,6],[8,7],[14,5],[4,4]],
   [[0,7],[4,3],[14,0],[18,1],[20,5],[16,9],[7,10],[1,9], [2,7],[9,7],[18,3],[12,3]],
   [[0,4],[4,0],[10,0],[18,4],[19,8],[16,11],[8,12],[2,9], [2,4],[11,8],[16,7],[6,3]],
   [[0,7],[2,2],[7,0],[14,1],[16,8],[13,12],[5,13],[1,11], [3,8],[8,9],[13,5],[10,3]],
   [[0,6],[4,2],[16,0],[20,1],[24,6],[22,11],[10,13],[3,10], [4,7],[14,8],[21,5],[17,3]],
   [[0,8],[3,3],[11,0],[19,2],[22,10],[17,14],[7,15],[1,13], [3,9],[11,10],[18,7],[6,6]],
   [[0,8],[5,2],[16,0],[23,3],[27,8],[24,12],[11,14],[2,12], [4,7],[10,9],[23,6],[14,4]],
   [[0,9],[4,5],[18,0],[24,1],[26,7],[20,14],[7,16],[1,13], [4,10],[14,10],[23,4],[17,4]],
   [[0,6],[5,1],[13,0],[24,4],[29,11],[26,16],[14,17],[3,13], [4,6],[15,10],[25,10],[7,3]],
   [[0,10],[5,4],[12,0],[24,1],[31,8],[27,15],[13,18],[2,15], [5,9],[17,12],[27,7],[20,5]]
 ];
 // Shadow and sun-facing planes have independent ramps. Reflected blue
 // light reduces their contrast underwater without reducing opacity.
 const dry=[
   [0x17272b,0x3b3735,0x584d44,0x393e2d,0x5c5c3f,0x726554],
   [0x2c4042,0x69645b,0x9f916e,0x585e3b,0x898652,0xc5b88f],
   [0x495656,0xa2947a,0xddc993,0x828147,0xb9af60,0xffefd3]
 ];
 const submerged=[
   [0x0b2d43,0x173d4e,0x244957],
   [0x124355,0x326565,0x51847d],
   [0x1e6269,0x528d85,0x81b59e]
 ];
 function mix(a,b,t){
   const channel=k=>Math.round((a>>k&255)*(1-t)+(b>>k&255)*t);
   return channel(16)<<16|channel(8)<<8|channel(0)
 }
 const clamp=t=>Math.max(0,Math.min(1,t));
 const facet=[0,-.85,-.58,-.3,0,.36,.66,1];
 function paint(seed,light,wet){
   const [a,b,c,d,e,f,g,h,l,m,r,patch]=profiles[seed],w=e[0]+1,n=g[1]+1;
   const tile=document.createElement('canvas');
   tile.width=w;tile.height=n;
   const ctx=tile.getContext('2d'),image=ctx.createImageData(w,n);
   const tones=new Uint8Array(w*n),foot=new Uint8Array(w);
   const ramps=wet?submerged:dry,k=light>>1;
   const [shade,middle,sun,lichen,moss,gleam]=ramps[k].map((v,i)=>light%2?mix(v,ramps[k+1][i],.5):v);
   function line(t,[x,y],[u,v]){
     const steps=Math.max(1,Math.abs(u-x),Math.abs(v-y));
     for(let i=0;i<=steps;i++)tones[Math.round(y+(v-y)*i/steps)*w+Math.round(x+(u-x)*i/steps)]=t
   }
   function face(t,...points){
     const cross=[];
     for(let y=0;y<n;y++){
       cross.length=0;
       for(let i=0;i<points.length;i++){
         const [u,v]=points[i],[x,z]=points[(i+1)%points.length];
         if((v>y)!==(z>y))cross.push(Math.round(u+(x-u)*(y-v)/(z-v)))
       }
       cross.sort((u,v)=>u-v);
       for(let i=0;i<cross.length;i+=2)tones.fill(t,y*w+cross[i],y*w+cross[i+1]+1)
     }
     points.forEach((p,i)=>line(t,p,points[(i+1)%points.length]))
   }
   // Irregular fractured planes, a cool contact shadow and a broad shelf
   // of warm stone. The ledge pitch changes with each profile.
   face(1,a,b,c,d,e,f,g,h);
   face(2,r,e,f,g,m);
   face(3,h,l,m,g);
   face(4,a,l,h);
   face(3,d,e,r);
   face(4,a,b,c,d,r,m,l);
   face(seed%3===1?5:6,b,c,d,r,m,l);
   const q=[Math.round((b[0]+c[0]+m[0])/3),Math.round((b[1]+c[1]+m[1])/3)];
   face(seed%3===1?6:5,b,c,q,l);
   if(seed%2)face(5,c,d,r);
   if(seed%3!==2)line(7,b,c);
   if(seed%3===2)line(7,c,d);
   if(seed%2===0)line(6,l,m);
   // Break the forward face of the larger stones with a slanted seam.
   if(seed>=6&&seed%3!==0){
     const [u,v]=m;
     line(2,[u-1,v+1],[u-2,v+3]);
     line(4,[u-2,v+1],[u-3,v+3]);
     line(6,[u-4,v-1],[u-1,v])
   }
   for(let y=0,i=0;y<n;y++)for(let x=0;x<w;x++,i++){
     const t=tones[i];
     if(!t)continue;
     // Round off unsupported tips at the joints between two facets.
     const adjacent=!!(x&&tones[i-1])+!!(x<w-1&&tones[i+1])+!!tones[i-w]+!!tones[i+w];
     if(adjacent<2){tones[i]=0;continue}
     foot[x]=y
   }
   // Vary the light over each plane, following the ridge l–m–r. The
   // rounded crown matters more than the fracture underwater.
   const [px,py]=patch,lean=seed%2?.35:-.35;
   for(let x=0;x<w;x++){
     const [start,end]=x<m[0]?[l,m]:[m,r];
     const ridge=start[1]+(end[1]-start[1])*clamp((x-start[0])/(end[0]-start[0]));
     const u=x/(w-1)-.38;
     for(let y=0;y<=foot[x];y++){
       const i=y*w+x,t=tones[i];
       if(!t)continue;
       const v=y/(n-1)-.15,crown=.92-2.15*u*u-2.35*v*v;
       const slope=(ridge-y)/n,ledge=clamp(.5+slope*2.4)*2-1;
       const value=wet?.54*crown+.19*ledge+.27*facet[t]:.39*crown+.25*ledge+.36*facet[t];
       const contact=.22*clamp(1-(foot[x]-y)/(n*.30));
       const tone=Math.round((value-contact-.06)*8)/8;
       let color=tone<0?mix(middle,shade,clamp(-tone)):mix(middle,sun,clamp(tone));
       if(!wet){
         // A single connected cushion with a lit lip and receding sides.
         const dx=(x-px)/(.21*w),dy=(y-py)/(.24*n)+lean*dx;
         const cover=Math.max(1-1.5*dx*dx-dy*dy,.78-3*(dx-.78)**2-2*(dy+.38)**2);
         const amount=.82*clamp(cover*1.45)*clamp(slope*5);
         if(light>=2)color=mix(color,gleam,.4*clamp((tone-.78)*6));
         if(amount>0)color=mix(color,mix(lichen,moss,clamp(.74-.42*dy-.19*dx)),amount)
       }
       const j=i*4;
       image.data[j]=color>>16;image.data[j+1]=color>>8&255;image.data[j+2]=color&255;image.data[j+3]=255
     }
   }
   ctx.putImageData(image,0,0);
   const width=w*S,height=n*S,offset=(w>>1)*S;
   return {width,height,frame:tile,draw(g,x,y,t){
     if(g.imageSmoothingEnabled)g.imageSmoothingEnabled=false;
     g.drawImage(tile,x-offset,y-height,width,height)
   }}
 }
 function make(seed,light,wet){
   const key=seed*10+light*2+(wet?1:0);
   return cache[key]??=paint(seed,light,wet)
 }
 return {make}
})();
