// Paint directly onto the 84 × 68 native character buffer. One palette
// index covers one whole cell. No second transform or antialiased brush.
const greatswordTrack=new Map();
function manatoWake(p,body,rgba,raised){
 if(p.deflect||!p.showEdge||p.act!=='attack'||p.weapon!==2||!isManato())return;
 const seq=stages[2][p.move],frame=p.frame??p.u*seq.frames;
 const contacts=seq.contacts.filter(([h])=>frame>h-3.4&&frame<h+5.8);
 if(!contacts.length)return;
 const ink=new Uint8Array(W*H);
 const colors=[0,0xde4a2c,0xff8c3c,0xffcd6b,0xfff7d0];
 const sample=(tick)=>{
   const fromLast=p.move===0&&p.entry?.act==='attack';
   const n=Math.round(tick*4),key=fromLast?'loop'+p.d+'/'+n:(p.d*stages[2].length+p.move)*1000+n;
   if(!greatswordTrack.has(key)){
     const shot=pose(sampleStroke(2,p.move,n/4,p.d,0,fromLast?p.entry:null));
     const [a,b]=shot.bones.find(t=>t[2]==='edge');
     const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
     greatswordTrack.set(key,[b[0],b[1],(b[0]-a[0])/l,(b[1]-a[1])/l,shot.pair[0][4]]);
   }
   return greatswordTrack.get(key)
 };
 for(const [h] of contacts){
   const k=frame-h,offset=p.move===1?.75:0;
   const strength=clamp((k+3.4-offset)/1.8)*smooth((5.8-k)/4.5);
   const first=h-(p.move===3?2.35:3)+offset;
   const tick=p.poseF??frame;
   const last=Math.min(tick,h+(p.move===3?1.55:1.25)+offset);
   if(last<=first+.25||strength<.06)continue;
   // As the hands stop the wake runs towards the point and breaks up.
   const start=mix(first,last,smooth((k-.52)/5.4)*.92);
   const tip=body.bones.find(t=>t[2]==='edge')[1];
   const path=[];
   for(let n=Math.floor(start*4);n<Math.ceil(last*4);n++)path.push(sample(n/4));
   const a=body.pair[0],l=Math.hypot(tip[0]-a[0],tip[1]-a[1])||1;
   const end=[...tip,(tip[0]-a[0])/l,(tip[1]-a[1])/l,a[4]];
   path.push(tick<=last+.33?end:sample(last));
   for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i];
     const steps=Math.max(1,Math.ceil(2*Math.hypot(a[0]-b[0],a[1]-b[1])));
     for(let j=0;j<steps;j++){
       const v=j/steps,u=(i-1+v)/(path.length-1);
       const x=mix(a[0],b[0],v),y=mix(a[1],b[1],v);
       const nx=mix(a[2],b[2],v),ny=mix(a[3],b[3],v);
       const w=Math.sin(Math.PI*u)**.74*(.65+.52*u)*strength;
       const put=(r,color)=>{
         const ix=O+Math.floor(x+nx*r),iy=B+Math.floor(y+ny*r);
         if(ix<0||ix>=W||iy<0||iy>=H)return;
         const key=ix+W*iy;
         if(rgba[key*4+3])return;
         if(color>ink[key])ink[key]=color;
       };
       // A narrow, dark ember line on the inner edge. The brightest
       // part is a solid cluster, never a string of sub-pixel highlights.
       const width=(p.move===0?4.6:3.6)*w;
       for(let r=0;r<width;r+=.42){
         const level=r<width*.22?3:r<width*.59?4:r<width*.84?2:1;
         put(.72-r,w<.22?2:level);
       }
       if(w>.38&&u>.21&&u<.55)put(2.1,3);
       if(w>.52&&u>.46&&u<.72)put(-width-1.25,2)
     }
   }
 }
 for(let i=0;i<ink.length;i++){
   const c=ink[i];if(!c)continue;
   const col=colors[c],p0=4*i;
   rgba[p0]=col>>16;rgba[p0+1]=col>>8&255;rgba[p0+2]=col&255;
   rgba[p0+3]=[0,166,212,245,255][c];if(raised)raised[i]=1
 }
}
