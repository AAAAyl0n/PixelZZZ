// Native 3.4 unit texels. The back pass draws short speed lines and receding
// trails, the front pass only the near highlights. No stored particles.
const EtherFX=(()=>{
 const S=3.4,W=96,H=96,X=48,Y=57,near=20;
 const layers=[],stamp=new ImageData(W,H),pixels=stamp.data;
 function makeLayer(){
   const tile=document.createElement('canvas');tile.width=W;tile.height=H;
   return tile.getContext('2d')
 }
 const ink=[0x352035,0xff682e,0xffce46,0xffffd8];
 let painted=false,visible=null,distance=0;
 function dot(x,y,tone,gain){
   const col=X+Math.round(x/S),row=Y+Math.round(y/S);
   if(col<0||col>=W||row<0||row>=H)return;
   if(visible&&!visible(col-X,row-Y,distance))return;
   const i=(row*W+col)*4;
   const alpha=Math.round(gain*255);
   if(alpha<=pixels[i+3])return;
   painted=true;
   const rgb=ink[tone];
   pixels[i]=rgb>>16;pixels[i+1]=(rgb>>8)&255;pixels[i+2]=rgb&255;pixels[i+3]=alpha
 }
 // A dark edge keeps highlights readable in both shade and yellow grass.
 function glint(x,y,tone,gain){
   dot(x,y+S,0,gain*.76);dot(x,y,tone,gain)
 }
 function flash(x,y,k){
   for(const j of [-1,1])for(const i of [-1,1])dot(x+i*S,y+j*S,1,k*.92);
   for(let i=1;i<=3;i++){
     const u=i*S,a=k*(1.13-.14*i),tone=i===1?3:i===2?2:1;
     glint(x-u,y,tone,a);glint(x+u,y,tone,a);
     glint(x,y-u,tone,a);glint(x,y+u,tone,a)
   }
   glint(x,y,3,k)
 }
 function slam(v,t,front){
   const p=Duel.forecast(v),r=HammerField.radiusOf(false);
   const x=p.x-v.x,y=p.y-v.y,h=EtherMoves.depth;
   if(t<0)return;
   // A few short ballistic chips. Keep the existing crater and grass pass.
   for(let i=0;i<11;i++){
     const a=i*2.4,dx=Math.cos(a),dy=Math.sin(a);
     const u=cap(t/(.135+.025*(i%4))),d=8+(r+5*(i%3))*(1-(1-u)**2);
     distance=y/h+dy*d;
     if((distance>0)!==front)continue;
     const lift=4*u*(1-u)*(12+6*(i%4));
     glint(x+dx*d,y+dy*d*h-lift,i%2?2:3,1-u*u);
     dot(x+dx*(d-S),y+dy*(d-S)*h-lift+S,1,1-u)
   }
 }
 function draw(g,v,front,depthTest=null){
   const s=v.spec,t=v.time;
   if(!s||!v.hp||s.ground&&s.id!=='slam')return;
   if(s.id==='gravity')return pull(g,v,front,depthTest);
   const ram=s.id==='ram';
   const big=s.id==='cleave',chase=s.id==='chase',arc=s.arc;
   const lead=s.ground||ram?0:chase?.32:arc?.018:s.start-s.launch;
   const life=s.ground?.21:big?.094:arc?.088:.078;
   if(t<s.start-lead||t>=s.end+life)return;
   pixels.fill(0);painted=false;visible=front?depthTest:null;
   if(ram)charge(v,s,t,front);
   else if(s.ground)slam(v,t-s.start,front);
   else{
     if(chase)rush(v,s,t,front,lead);
     trail(v,s,t,front,life,big,chase)
   }
   visible=null;
   if(!painted)return;
   // Keep the occluded and near passes separate until both have composited.
   const layer=2*(v.slot??0)+Number(front);
   const c=layers[layer]??=makeLayer();
   c.putImageData(stamp,0,0);
   g.save();g.imageSmoothingEnabled=false;
   g.drawImage(c.canvas,Math.round(v.x)-X*S,Math.round(v.y)-Y*S,W*S,H*S);g.restore()
 }
 function charge(v,s,t,front){
   const ax=Math.cos(v.angle),ay=Math.sin(v.angle),h=EtherMoves.depth;
   // The turn on parry also turns the slipstream. When moving away,
   // draw both streaks beneath the back, even as the tail passes near.
   const span=Math.min(90,v.travel||0)*ease((t-s.start)/.09);
   const strength=1-ease((t-s.end)/.076);
   for(let i=0;i<6;i++){
     const side=i%2?1:-1,w=side*(i<2?30:i<4?39:19);
     const k=cap(span/(40+i*5)),offset=(t*11+i*.618)%1;
     const head=9-offset*22,tail=span*(i<2?.96:i<4?.61:.37);
     for(let n=0;n<tail;n+=1.7){
       const u=n/tail,f=head-n,b=w*(1+.17*u*u);
       distance=ay*f+ax*b;
       if((distance>0&&v.facing!==6)!==front)continue;
       const x=ax*f-ay*b,y=h*distance-(i<2?59:i<4?39:17)+5*u;
       const gain=(1-u)*k*strength*(i<2?.95:.72);
       glint(x,y,u<.19?3:u<.66?2:1,gain);
       if(i<2&&u>.12&&u<.55)dot(x,y+S,1,gain*.85)
     }
   }
 }
 // The pull exceeds the standard 96-texel tile. Draw short tapering
 // paths directly at the same pitch, with the caster depth test for
 // the rising tips. Time determines every path, including during seeks.
 function pull(g,v,front,test){
   const {spec:s,time:t}=v;
   if(t<s.pullStart||t>=s.pullEnd+.15)return;
   const age=t-s.pullStart,fade=ease(age/.11)*(1-ease((t-s.pullEnd)/.15));
   g.save();g.translate(Math.round(v.x),Math.round(v.y));
   const opacity=g.globalAlpha;
   for(let i=0;i<18;i++){
     const duration=.35+.077*(i%4),p=(age/duration+i*.618034)%1;
     const edge=i%3===0;
     for(let n=edge?18:6;n>=0;n--){
       const u=p-.008*n;
       if(u<0)continue;
       const r=(s.pull-14)*(1-u**1.35)+8;
       const a=i*2.39996+.46*u;
       const z=Math.sin(a)*r;
       // Spiral into the chest, never through the back of the caster.
       if((z>0&&v.facing!==6)!==front)continue;
       const x=Math.round(Math.cos(a)*r/S);
       const y=Math.round((EtherMoves.depth*z-4-62*ease((u-.49)/.51))/S);
       if(front&&test&&!test(x,y,z))continue;
       const alpha=fade*Math.sin(Math.PI*p)*(1-n/19);
       g.globalAlpha=opacity*alpha*(edge?.92:.73);
       g.fillStyle=n>9?'#8258c5':n?'#d1b2ff':'#fff4ff';
       g.fillRect((x-.5)*S,(y-.5)*S,S,S);
       if(!n){
         g.fillStyle=edge?'#814bc1':'#544255';
         g.fillRect((x-.5)*S,(y+.5)*S,S*(edge?2:1),S)
       }
     }
   }
   g.restore()
 }
 // Reconstruct the same projected hand as the sprite, including where
 // a rushing body stopped short of its nominal drive. Depth is measured
 // from the current root, not the one at the time of the sample.
 function tip(v,time,big){
   const travel=Math.min(v.travel,EtherMoves.drive(v.spec,time)),lag=v.travel-travel;
   const m=EtherMoves.motion({...v,time,travel});
   const q=Rival.strikeTip(v.facing,m,big),dz=Math.sin(v.angle)*lag;
   // A receding rush cannot drag a far-side streak in front of the body.
   return {x:q.x-Math.cos(v.angle)*lag,y:q.y-dz*EtherMoves.depth,z:q.z-Math.max(0,dz)}
 }
 function rush(v,s,t,front,lead){
   const u=(t-s.start+lead)/.13;
   if(u>0&&u<1){
     const q=tip(v,t,false);
     distance=q.z+4*S;
     if((q.z>near)===front)flash(q.x,q.y,Math.sin(u*Math.PI)**.65)
   }
   if(front||t<=s.launch)return;
   // Short acceleration streaks stay behind the legs. Never extrapolate
   // them past a stopped body or through the head on a receding dash.
   const ax=Math.cos(v.angle),ay=Math.sin(v.angle);
   const slip=Math.max(0,v.travel-EtherMoves.drive(s,t-.077));
   for(const side of [-1,1]){
     const width=side*18,span=slip*(side<0?.84:.64);
     for(let j=0;j<span;j+=2){
       if(j>span*.38&&j<span*.53)continue;
       const r=-10-j,h=side<0?28:17;
       glint(ax*r-ay*width,EtherMoves.depth*(ay*r+ax*width)-h,j<span*.33?2:1,.74*(1-(j/span)**2))
     }
   }
 }
 // Sweep a short tapered ribbon along the sampled fist path. Interpolate
 // depth locally, so the tail can already be occluded while the fist is
 // still visible (and vice versa). Only forward sections clear the chest.
 function trail(v,s,t,front,life,big,chase){
   const arc=!!s.arc,head=Math.min(s.end,t);
   const first=arc?s.start-.018:chase?s.start-.098:s.launch;
   const tail=Math.max(first,t-(big?.091:arc?.084:chase?.075:.094));
   if(head<=tail)return;
   const gain=ease((t-first)/(arc?.034:.055))*(1-ease((t-s.end)/life));
   const steps=Math.ceil((head-tail)*96),path=[];
   for(let i=0;i<=steps;i++)path.push(tip(v,mix(tail,head,i/steps),big));
   const a=path[0],b=path[steps],dx=b.x-a.x,dy=b.y-a.y;
   const span=Math.hypot(dx,dy),mirror=v.facing>=3&&v.facing<=5?-1:1;
   const nx=-dy*mirror/(span||1),ny=dx*mirror/(span||1);
   for(let j=1;j<=steps&&span>3;j++){
     const p=path[j-1],q=path[j];
     const n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)*2/S));
     for(let i=0;i<=n;i++){
       const u=i/n,w=(j-1+u)/steps,z=mix(p.z,q.z,u);
       if((z>near)!==front)continue;
       distance=z;
       const x=mix(p.x,q.x,u),y=mix(p.y,q.y,u);
       const alpha=gain*(.14+.86*ease(w/.68)),bend=4*w*(1-w);
       if(arc){
         const len=Math.hypot(x,z)||1,ux=x/len,uy=z/len*.66;
         const r=S*(big?2.6:1.8);
         glint(x+r*ux,y+r*uy,w>.53?3:w>.24?2:1,alpha);
         if(w>.17)glint(x+(r-S)*ux,y+(r-S)*uy,1,alpha*.87);
         if(big&&w>.37)dot(x+(r-2*S)*ux,y+(r-2*S)*uy+S,1,alpha*.62);
         if(w>.23&&w<.81)glint(x+(r+2*S)*ux,y+(r+2*S)*uy-S,2,alpha*bend*.81)
       }else{
         // Paired streams around the gauntlet converge just at the lip.
         const edge=S*(1.7+(chase?2.8:2.1)*bend+1-w);
         glint(x+nx*edge,y+ny*edge,w>.76?3:w>.37?2:1,alpha);
         if(w>.32&&w<.93)dot(x+nx*(edge-S),y+ny*(edge-S),w<.58?1:2,alpha*.83);
         const back=S*(1.65+bend*1.48);
         if(w>.21)glint(x-nx*back,y-ny*back,w>.84?3:w>.55?2:1,alpha*.83)
       }
     }
   }
   if(arc||t<s.start-.026||(b.z>near)!==front)return;
   // Keep the pressure ridge on the striking edge even when a head-on
   // view foreshortens the path to a few texels at the end of the punch.
   const ax=Math.cos(v.angle),ay=Math.sin(v.angle)*EtherMoves.depth;
   const l=Math.hypot(ax,ay),ux=ax/l,uy=ay/l;
   const power=gain*ease((t-s.start+.026)/.024);
   distance=b.z+S*3;
   for(let i=-12;i<=12;i++){
     const f=i/12,z=Math.abs(f),amp=power*(1-z*z*.94);
     const across=f*(chase?5.9:5.2),forward=3-z*z*4.2;
     const x=b.x+S*(ux*forward-uy*across),y=b.y+S*(uy*forward+ux*across);
     glint(x,y,z<.23?3:z<.59?2:1,amp);
     if(z<.65)dot(x-S*ux,y-S*uy,2,amp*.82)
   }
 }
 return {draw}
})();
