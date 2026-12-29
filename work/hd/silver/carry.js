// Horizontal scabbard across the back of the belt. Each row contains
// the grip on the wearer's right and the lower cap on the wearer's left.
const backSockets=[
 [-5.9,1.6,-5.7,-3.6],[-7.5,1.45,4.6,-2.5],[-6.5,0,10.35,0],[-1.85,-1.5,10.2,2.3],
 [5.9,-1.6,5.7,3.6],[7.35,-1.5,-4.75,2.6],[6.6,0,-10.4,0],[1.8,1.5,-10.2,-2.4]
];
function backRail(hip,angle,tilt,drag,run,beat,stride,sprint){
 const v=mod8(angle),i=Math.floor(v);
 const [x,y,tx,ty]=between(backSockets[i],backSockets[(i+1)%8],v-i);
 const c=Math.cos(v*Math.PI/4);
 const dragTip=clamp(drag*.013+(run?Math.sin(beat*2-.68)*stride*(.32+.25*sprint):0),-.66,.66);
 const X=hip[0]+x+.13*tilt,Y=hip[1]+y;
 const vx=tx-x,vy=ty-y+dragTip;
 const size=Math.min(1,17.6/Math.hypot(vx,vy));
 return [X,Y,vx*size,vy*size,c*.61-.36*Math.sin(v*Math.PI/4)]
}
function layRail(put,bone,row,depth,dock){
 const [x,y,dx,dy]=row,l=Math.hypot(dx,dy)||1;
 const h=[Math.round(x),Math.round(y)],end=[h[0]+dx,h[1]+dy];
 const r=Math.atan2(-dx,dy)/D;
 const along=t=>[h[0]+dx*t/17,h[1]+dy*t/17];
 put(depth,'tail',along(3.7),dx>0?-1:1,r,1,l/17);
 if(!dock.equipped){
   put(depth+.03,'holdTail',along(-4.15),dx>0?-1:1,r,1,l/17);
   bone(h,end,'edge')
 }
 const axis=[...h,dx,dy,row[4]];
 if(dock.reverse)Object.defineProperty(axis,'backhand',{value:dock.reverse});
 return axis
}
// Walk and sprint are projected on the travel axis, while the shoulder
// spacing follows the chest. The hands still counter-swing when backing up.
function looseArms(shoulder,angle,run,beat,stride,sprint,gx,gy,t){
 const a=angle*Math.PI/4,ca=Math.cos(a),sa=Math.sin(a);
 const drive=run?smooth(stride):0;
 const track=gx*ca+gy*sa,across=gx*sa-gy*ca;
 return [0,1].map(j=>{
   const k=j?-1:1,sh=shoulder(j);
   const pulse=k*Math.sin(beat-.23-.11*sprint);
   const forward=pulse*track;
   const front=Math.max(0,forward),back=Math.max(0,-forward);
   const sway=drive*pulse*(3.52+1.95*sprint)*(1-.42*across*across-.21*clamp(-track));
   const outward=(1.5+.55*Math.abs(ca))*(1-drive*.24);
   const side=-k*sa;
   const restX=sh[0]+side*outward+.73*ca;
   const restY=sh[1]+5.99+ca*k*.20;
   // In a strafe less of the swing crosses the torso.
   const x=restX+sway*gx*(1-.47*Math.abs(across))+.18*ca*drive
      +k*sa*drive*front*(.5+.56*sprint);
   const y=restY-drive*(.35+sprint*.94+front*front*(1.94+1.1*sprint)
     +back*back*(.64+.9*sprint)+across*across*pulse*pulse*.74)
     +gy*sway*.27-(1-drive)*.19*Math.sin(t*3.5-.14*j);
   const z=ca*k+.5*sa+drive*gy*pulse*.42;
   return [x,y,0,0,clamp(z,-1,1)]
 })
}
function dockCycle(state){
 const {p,free,row,entry,attack,join,rail,poseTime:f,move,seq,sh,headDir,act,carryMix,d,dx,dy,run,turnWrist}=state;
 const incoming=!!(act==='attack'&&entry?.act==='attack'&&entry.drawn);
 const docking=act!=='attack'&&entry?.act==='attack'&&entry.drawn&&carryMix<1;
 const swinging=act==='attack'&&f<seq.frames;
 const pull=[8.85,7.65,7.4][move],release=[23.25,21.1,49.25][move];
 const left=seq.frames-f;
 const open=swinging&&!incoming&&f<pull;
 const close=swinging&&f>release||docking;
 let equipped=true,grabbing=false,load=0;
 const hands=free.map((base,j)=>{
   const prev=entry?.pair?.[j];
   if(!prev||carryMix>=1||incoming||docking)return base.slice();
   return between([prev[0],prev[1],0,0,prev[4]],base,smooth(carryMix))
 });
 let pair=p;
 if(!swinging&&!docking){
   return {pair:hands,equipped:false,grabbing:false,load:0}
 }
 if(open||close){
   // The glove first goes back to the belt, then slides along the rail.
   // Forward rotation of the forearm starts only outside the scabbard.
   const span=open?pull:docking?1:seq.frames-release;
   const u=clamp(open?f/span:docking?1-carryMix:left/span);
   const runningTurn=open&&entry?clamp(Math.abs(shortTurn(entry.bearing,d))/3):0;
   const reach=smooth(u/(.38+.057*runningTurn)),lift=smooth((u-.395)/.284);
   const clear=smooth((u-(close?.5:.545))/(close?.5:.455));
   const target=docking?entry.pair:row;
   const [x,y,bx,by,z]=rail,L=Math.hypot(bx,by)||1;
   const m=hands[0],theta=state.angle*Math.PI/4;
   const slide=3.88*lift/17;
   const arc=Math.sin(reach*Math.PI),outward=-Math.sin(theta)*.96-Math.cos(theta)*.64;
   const pocket=[mix(m[0],x,reach)+arc*outward-slide*bx,
     mix(m[1],y,reach)-slide*by-.45*arc-.57*lift,bx,by,mix(m[4],z,reach)];
   const main=between(pocket,target[0],clear);
   // The hand glides around the outside of the sword hip. Let the elbow
   // lead the return, then aim the point into the throat of the sheath.
   const swing=Math.sin(Math.PI*clear);
   const flank=clamp(-Math.sin(theta)-.68*Math.cos(theta),-1,1);
   main[0]+=flank*swing*(close?2.85:1.72);
   main[1]+=swing*(close?2.1:.45);
   if(close){
     // In a rear three-quarter pose the scabbard is almost edge-on. Clear
     // the shoulder before lining up with it, then tuck in along the belt.
     const rear=clamp((-dy-.2)*2);
     main[0]+=rear*Math.max(0,dx)*swing*3.3;
     main[1]+=swing*(.86+rear*.52)
   }
   // Choose the winding at the key, never from a new shortest arc each
   // tick. A screen reversal is foreshortened as the tip passes in depth.
   const at=backRail([0,0],docking?entry.bearing:d,0,0,false,0,0,0);
   const ref=Math.atan2(at[3],at[2]),dest=Math.atan2(target[0][3],target[0][2]);
   const short=r=>Math.atan2(Math.sin(r),Math.cos(r));
   const start=short(Math.atan2(by,bx)-ref),sweep=short(dest-ref)-start;
   // Let the point settle under the weight of the last cut. Project the
   // dip sideways only while the blade is fully clear of the belt.
   const settle=close&&move===2?Math.sin(Math.PI*clamp((1-u)/.425))**2:0;
   const theta0=ref+start+clear*sweep-.45*dx*settle;
   const exposed=mix(Math.max(2.55,L*.15),L,smooth((u-.42)/.43));
   const len=mix(exposed,Math.hypot(target[0][2],target[0][3]),clear)*(1-.33*swing*Math.min(1,Math.abs(sweep)/Math.PI))*(1-.18*settle*dx*dx);
   main[2]=Math.cos(theta0)*len;main[3]=Math.sin(theta0)*len;
   if(close){
     const behind=smooth((.95-clear)/.62);
     main[4]=mix(main[4],z,behind);
     // Before the hand settles into the scabbard socket, the blade
     // foreshortens in depth as its point aligns with the mouth.
     const pass=swing*clamp((.93-clear)/.47);
     const through=Math.abs(dx)>.8?.29:.56;
     main[3]=mix(main[3],by*len/L,pass*through);
     main[2]*=1-.16*pass;
   }
   const off=between(hands[1],target[1],smooth(u));
   off[0]+=dx*Math.sin(u*Math.PI)*1.02;
   off[1]-=.68*Math.sin(u*Math.PI);
   equipped=u>.442;grabbing=u>.315&&!equipped;load=reach*(1-clear);
   if(!equipped){main[2]=main[3]=0}
   pair=[main,off];
 }else if(incoming&&join&&carryMix<1){
   if(f===0)pair=entry.pair.map(a=>a.slice());
   else{
     // Decide the winding at a fixed point of the transfer, not against
     // the moving destination. A reversal then rolls through the palm
     // without the shortest arc changing sides during a turn.
     const axis=t=>swordPair(step(book[seq.kind],t),d,sh,dx,dy,seq.kind)[0];
     const begin=entry.pair[0],mid=axis(seq.entry*.5),now=axis(f);
     const turn=(a,b)=>Math.atan2(a[2]*b[3]-a[3]*b[2],a[2]*b[2]+a[3]*b[3]);
     const angle=Math.atan2(begin[3],begin[2])+smooth(carryMix)*(turn(begin,mid)+turn(mid,now));
     const blade=pair[0],len=Math.hypot(blade[2],blade[3]);
     blade[2]=len*Math.cos(angle);blade[3]=len*Math.sin(angle)
   }
 }
 // A linked stroke inherits the solved hand, including the lead correction.
 // Apply only the new pose's share while the preceding key fades.
 const fresh=docking?smooth(carryMix*2):incoming&&join?smooth(carryMix):1;
 // Always store the actual grip-to-tip vector. A backhand only reverses
 // the local palm axis used by the elbow and grip, never the blade itself.
 const reverse=move===0?1:move===1?1-smooth((f-1.25)/4.1):0;
 if(equipped&&reverse)Object.defineProperty(pair[0],'backhand',{value:reverse});
 return {pair,equipped,grabbing,load,fresh,reverse}
}

// Throw the elbow first, then let the glove lead the guard. A blade
// projected toward the camera can cross the forearm in screen space.
// Limit the visible fold without treating projected elbow length as fixed.
function leadWrist(pair,dock,sh){
 if(!dock.equipped)return;
 const hand=pair[0],len=Math.hypot(hand[2],hand[3])||1;
 const nx=hand[2]/len,ny=hand[3]/len;
 const along=(hand[0]-sh[0])*nx+(hand[1]-sh[1])*ny;
 const k=(1-dock.load)*smooth((len-1)/5)*(dock.fresh??1);
 const carry=2.45*(1-Math.exp(-Math.max(0,.96-along)*.37))*k;
 const back=dock.reverse||0;
 const trail=clamp((along-4.25)*.65,0,1.45)*k;
 const offset=mix(carry,-trail,back);
 hand[0]+=nx*offset;hand[1]+=ny*offset
}
function liftShoulder(sh,hx,hy,blade,load){
 const length=Math.hypot(blade[2],blade[3])||1;
 const nx=blade[2]/length,ny=blade[3]/length;
 const vx=hx-sh[0],vy=hy-sh[1],proj=(nx*vx+ny*vy)*(1-2*(blade.backhand||0));
 // The scapula slides as the hand reaches back, lifting the arm as a
 // unit. Do not extend a forearm down through its own sword.
 const back=blade.backhand||0;
 const k=smooth((-proj-.45)/(6-1.75*back))*(.4+.17*back)*(.65+.35*load);
 sh[0]+=vx*k;sh[1]+=vy*k-load*.68
}
function wristHinge(sh,hand,elbow,blade,load){
 const len=Math.hypot(blade[2],blade[3])||1;
 const grip=blade.backhand||0;
 const rotation=grip*Math.PI,co=Math.cos(rotation),si=Math.sin(rotation);
 const u=(co*blade[2]-si*blade[3])/len,v=(si*blade[2]+co*blade[3])/len;
 const ax=hand[0]-elbow[0],ay=hand[1]-elbow[1];
 const reachX=hand[0]-sh[0],reachY=hand[1]-sh[1];
 const bend=reachX*u+reachY*v,side=reachY*u-reachX*v;
 // The local axes are the handle and the normal to its cutting edge.
 // Only constrain the default pose. Editor keys are applied afterwards.
 let f=ax*u+ay*v,b=ay*u-ax*v;
 const min=Math.max(bend-4.28,Math.min(.42+.66*grip-.56*load,bend+3.85));
 if(f<min){
   const ease=smooth((min-f)/1.3);
   const pole=clamp(side*.72+b*.26,-1,1);
   const target=pole*Math.max(1.36,Math.min(3.3,Math.abs(side)*.56));
   b=mix(b,target,ease*.64);
   f=min
 }
 const high=Math.sqrt(Math.max(.02,4.43**2-f*f));
 const low=Math.sqrt(Math.max(.02,4.44**2-(bend-f)**2));
 b=clamp(b,Math.max(-high,side-low),Math.min(high,side+low));
 return [hand[0]-u*f+v*b,hand[1]-v*f-u*b]
}
