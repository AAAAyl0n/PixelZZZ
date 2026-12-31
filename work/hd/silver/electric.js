// Every sample is a cell on the same sheet as the character. Never let the
// screen transform or the size of the viewport determine a brush diameter.
let sheenTile;
function cellSheet(){
 if(!sheenTile){
   sheenTile=document.createElement('canvas');sheenTile.width=W;sheenTile.height=H
 }
 const data=new Uint8ClampedArray(4*W*H);
 let dirty=false;
 const ink=(x,y,col,opaque=255)=>{
   x=O+Math.floor(x);y=B+Math.floor(y);
   if(x<0||y<0||x>=W||y>=H||opaque<4)return;
   const i=4*(y*W+x);
   data[i]=col>>16;data[i+1]=col>>8&255;data[i+2]=col&255;data[i+3]=opaque;
   dirty=true
 };
 const mark=(a,b,col,alpha=255)=>{
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))));
   for(let j=0;j<=n;j++)ink(mix(a[0],b[0],j/n),mix(a[1],b[1],j/n),col,alpha)
 };
 const send=(g,x,y,unit)=>{
   if(!dirty)return;
   sheenTile.getContext('2d').putImageData(new ImageData(data,W,H),0,0);
   g.save();g.imageSmoothingEnabled=false;
   g.translate(Math.round(x),Math.round(y));
   g.drawImage(sheenTile,-O*unit,-B*unit,W*unit,H*unit);
   g.restore()
 };
 return {ink,mark,send}
}
// Cubic through the sword's motion, with a rounded outside and a much
// sharper inside. A short shaping pass keeps foreshortened cuts readable.
function arcSpine(sample,from,to,shift){
 const A=sample(from),B=sample(mix(from,to,.32)),C=sample(mix(from,to,.70)),E=sample(to);
 if(shift){A[0]+=shift[0];A[1]+=shift[1]}
 const curve=(a,b,c,e,t)=>{
   const s=1-t;
   return a*s*s*s+3*b*s*s*t+3*c*s*t*t+e*t*t*t
 };
 const V=[E[0]-A[0],E[1]-A[1]],length=Math.hypot(...V)||1;
 let mid=[(B[0]+C[0])*.5,(B[1]+C[1])*.5];
 const cross=(x,y)=>(V[0]*y-V[1]*x)/length;
 const sag=cross(mid[0]-A[0],mid[1]-A[1]);
 const sign=shift?.[2]||(Math.abs(sag)>1.5?Math.sign(sag):Math.sign(cross(mid[0],mid[1]+12))||1);
 const rise=sign*clamp(Math.abs(sag)*1.64,length*(shift?.[3]||.23),Math.min(length*.64,19));
 const projection=(v)=>((v[0]-A[0])*V[0]+(v[1]-A[1])*V[1])/(length*length);
 const ba=clamp(projection(B)-.06,.015,.38),ca=clamp(projection(C)+.06,.62,.985);
 for(let i=0;i<2;i++){
   const k=rise*(i?V[0]:-V[1])/length;
   B[i]=mix(A[i],E[i],ba)+k*.95;
   C[i]=mix(A[i],E[i],ca)+k*1.05
 }
 const path=[];
 let len=0;
 for(let j=0;j<=48;j++){
   const u=j/48,q=A.map((a,i)=>curve(a,B[i],C[i],E[i],u));
   if(j)len+=Math.hypot(q[0]-path[j-1][0],q[1]-path[j-1][1]);
   path.push([...q,len])
 }
 if(len<1)return;
 const point=(t,off=0)=>{
   const d=clamp(t)*len;
   let j=1;
   while(j<48&&path[j][3]<d)j++;
   const a=path[j-1],b=path[j],l=b[3]-a[3]||.001,u=(d-a[3])/l;
   return [mix(a[0],b[0],u)-off*sign*(b[1]-a[1])/l,mix(a[1],b[1],u)+off*sign*(b[0]-a[0])/l,mix(a[2],b[2],u)]
 };
 return {len,point,path,sign}
}
function volt(g,x,y,p,unit=3.4,front=true){
 if(!hasSilver()||p.act!=='attack'||p.weapon!==0)return;
 const seq=stages[0][p.move],f=p.poseF??p.u*seq.frames,clock=p.frame??f;
 const cold=p.move===2,r=p.d*Math.PI/4,dx=Math.cos(r),dy=Math.sin(r);
 const strike=seq.contacts.find(([h])=>f>=h-3&&f<h+(cold?8:5.6));
 const charge=cold?Math.max(0,1-Math.abs(f-8)/3.15,1-Math.abs(f-37.6)/3.25):0;
 if(!strike&&!charge)return;
 const {ink,mark,send}=cellSheet();
 const edge=(t,k=1)=>{
    const [ax,ay,bx,by,z]=pose({...p,frame:t,poseF:t,u:t/seq.frames}).pair[0];
    const shift=(driveAt(seq,t)-driveAt(seq,f))*.13;
    return [ax+bx*k+dx*shift,ay+by*k+dy*shift*.78,z]
 };
 const gleam=0xf6ffff,ice=0xaee9ff,sky=0x68b8f9,blue=0x3959af,night=0x263973;
 // One travelling reflection builds up at the guard before each charged cut.
 if(charge>.04){
   const a=edge(f,.18),b=edge(f,.96);
   if((a[2]>-.1)===front){
     const at=t=>between(a,b,t),pp=at(.13+.63*(1-charge));
     const sx=Math.floor(pp[0])+.5,sy=Math.floor(pp[1])+.5;
     mark(at(.04),at(charge),sky,210);
     if(charge>.35)mark(at(.04),at(charge*.73),ice);
     const reach=Math.round(charge*3);
     for(let i=-reach;i<=reach;i++){
       ink(sx+i,sy,Math.abs(i)>1?sky:gleam);
       if(Math.abs(i)<reach)ink(sx,sy+i,Math.abs(i)>1?ice:gleam)
     }
     if(reach===3)ink(sx-2,sy-2,ice)
   }
 }
 if(strike){
   const [h]=strike,final=cold&&h===42,rotary=cold&&h===26;
   const t=f-h,age=clock-h;
   const swing=final?3.45:rotary?2.65:p.move===1?2.38:2.96;
   const stop=final?.87:1.42,capT=Math.min(f,h+stop);
   const damp=clamp((t-stop)/(cold?6.58:4.18)),peel=smooth(damp);
   const growth=smooth((t+swing)/swing);
   const from=h-swing;
   const factor=1.075;
   // Push the *tail* into silhouette when a cut is aimed down the camera
   // axis. The leading end always belongs to the actual, editable sword.
   const offset=final?{1:[9,-2,-1,.36],2:[-1,0,1,.31],6:[-9,-11]}:
     rotary?{6:[6,4]}:cold?{3:[10,12]}:
     p.move===0?{6:[-1,14],7:[0,6]}:{1:[-10,7]};
   const arc=capT>from+.01?arcSpine(a=>edge(a,factor),from,capT,offset[p.d]):null;
   if(arc&&damp<1){
     const {len,point,path,sign}=arc;
     const size=(final?5.2:rotary?3.65:cold?4.25:p.move===1?2.35:2.7)*clamp(len/24,.45,1);
     const power=(.5+.5*growth)*(1-peel);
     const tail=.09*clamp(1-growth)+peel*.50;
     const fade=255*(1-smooth((damp-.25)*1.34));
     // One opaque stepped silhouette. The delayed blue inner lip splinters
     // into islands while the white edge rapidly burns away.
     // Pixel-centre coverage instead of a line brush: the inner accent has
     // a clean one-cell gap and a tapered end, even at diagonal bearings.
     const xs=path.map(a=>a[0]),ys=path.map(a=>a[1]);
     const l=Math.floor(Math.min(...xs)-9),r=Math.ceil(Math.max(...xs)+9);
     const top=Math.floor(Math.min(...ys)-9),bottom=Math.ceil(Math.max(...ys)+9);
     const teeth=[.2,.35,1.36,.7,.12,.3,.95,.48,1.42,.84,.58,.15,.08,.52,1.07,.56];
     for(let j=top;j<=bottom;j++)for(let i=l;i<=r;i++){
       let dist=90,index=-1;
       const px=i+.5,py=j+.5;
       for(let k=0;k<=48;k++){
         const sx=px-path[k][0],sy=py-path[k][1],dd=sx*sx+sy*sy;
         if(dd<dist){index=k;dist=dd}
       }
       if(index<0)continue;
       const a=path[index],b=path[Math.max(0,index-1)],c=path[Math.min(48,index+1)];
       const ux=c[0]-b[0],uy=c[1]-b[1],span=Math.hypot(ux,uy)||1;
       const xx=px-a[0],yy=py-a[1];
       const u=(a[3]+(ux*xx+uy*yy)/span)/len;
       if(u<=tail||u>1)continue;
       const z=a[2],near=z>-.15&&!(Math.abs(px)<10&&py< -12);
       if(near!==front)continue;
       const v=(xx*uy-yy*ux)*sign/span+.35;
       const t=(u-tail)/(1-tail);
       const weight=Math.pow(Math.sin(Math.PI*t),.75)*(.63+.71*t);
       const w=weight*power*size;
       const bit=Math.floor(u*len*.64);
       const notch=teeth[(bit+h)%16];
       let col=0,alpha=fade;
       if(v>=0&&v<Math.max(.76*power,w)){
         col=cold?v<w*.5?gleam:v<w*.8?ice:sky:v<w*.77?0xfffce6:0xeed698;
       }else if(cold){
         const gap=v-w;
         const spike=weight*Math.min(1,power*2.25);
         if(gap>=0&&gap<spike*(.64+1.28*notch)&&notch>peel*.62){
           col=gap<.92*spike?blue:night
         }else if(t>.12&&t<.39&&gap>2.3&&gap<2.3+power*1.13&&notch>.22)col=blue;
         else if(final&&t>.55&&t<.70&&gap>2.9&&gap<3.85&&notch>.18)col=ice;
         else if(t>.18&&t<.61&&v> -2.55&&v< -2.55+.85*power&&notch>.38)col=ice;
       }else if(t>.13&&t<.56&&len>24){
         const inset=v-w-1.55;
         if(inset>0&&inset<power*1.22*Math.sin((t-.13)*Math.PI/.43)){
           col=0xfff6d5;alpha*=.91
         }
       }
       if(col)ink(i,j,col,alpha)
     }
     if(cold&&age>=-.001&&damp<.92){
       const expand=clamp(age/8);
       for(const [u,off,k] of [[.18,2.8,1],[.37,-5,0],[.69,2.7,1],[.81,-4,0],[.52,4.1,0]]){
         if(!final&&u===.52)continue;
         const s=u+.125*expand,b=off*(1+expand*.52)-(off<0?size*.52:0),a=point(s,b);
         if((a[2]>-.15)===front){
           const c=point(s+.032*(1-expand),b);
           mark(a,c,k?ice:blue,fade)
         }
       }
     }
   }
 }
 send(g,x,y,unit)
}

// A hit is a brief oblique nick with two chips, separate from a missed swing.
// The origin is the opponent's planted foot, never a sub-cell offset in pixels.
function voltHit(g,x,y,d,age,blue,unit=3.4){
 if(age<0||age>=.16)return;
 const {ink,mark,send}=cellSheet();
 const t=age/.16,s=1-(1-t)**3,dir=d*Math.PI/4;
 const color=blue?0x88ccff:0xffcf78,hot=blue?0xf1ffff:0xfffbe6,deep=blue?0x465aba:0xd76d46;
 const phi=dir+(Math.cos(dir)<-.25?1:-1)*.84;
 const dx=Math.cos(phi),dy=Math.sin(phi);
 const at=(a,k=0)=>[.5+dx*a-dy*k,-11.5+dy*a+dx*k];
 if(t<.50){
   const l=5+4.5*s,begin=l*(2*s*s-1);
   mark(at(begin,1),at(l*.85,1),color);
   mark(at(begin),at(l),hot);
   if(t<.24){
     mark(at(-1,-2),at(1,2),hot);mark(at(-1,1),at(1,-1),hot)
   }
 }
 const a=255*(1-smooth((t-.7)/.3));
 for(const [k,r] of [[1,1.15],[-1,.76],[1,-.91]]){
   const h=3+s*7*r,v=k*(1+4*s)+1.6*s*t;
   mark(at(h-(1-t)*2*r,v),at(h,v),r<0?deep:color,a);
   if(t<.61)ink(...at(h,v),hot)
 }
 send(g,x,y,unit)
}
function pixelDamage(g,x,y,amount,unit=3.4,crit=false){
 const {ink,send}=cellSheet();
 const numeral=[[7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],[7,4,7,1,7],[7,4,7,5,7],[7,1,1,2,2],[7,5,7,5,7],[7,5,7,1,7]];
 const chars=[[0,0,7,0,0],...Array.from(String(amount),c=>numeral[Number(c)])];
 const points=[];
 chars.forEach((rows,j)=>rows.forEach((v,i)=>{
   for(let k=0;k<3;k++)if(v&(4>>k))points.push([4*j-2*chars.length+k,i-5])
 }));
 for(let [a,b] of points)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)ink(a+i,b+j,0x362538,212);
 for(let [a,b] of points)ink(a,b,crit?(b===-1?0xff963d:0xffdf56):(b===-1?0xffdf98:0xfff6db));
 send(g,x,y,unit)
}
