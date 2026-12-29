function skirtLayer({put,bone,hip,cycle,d,baseD=d,act,u,t,lean,drag=0,q,windup,slam,move,weapon,run,attack,s,dx,dy,v,stepWeight,gaitPhase=0,gaitX=0,gaitY=0}){
 const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
 const weight=clip(stepWeight??(run?1:0),0,1);
 const [x,y]=hip,top=Math.round(y),phase=u*Math.PI*2;
 const wave=Math.sin(phase),lift=Math.cos(phase),stride=Math.abs(wave);
 const vertical=v===2||v===4,sideways=!vertical;
 const h=vertical?1:s;
 let dir=h,cloth=['Side','Quarter','Front','Away','North'][v];
 let rise=0,angle=clip(drag*.36,-10,10),origin=top,depth=6;
 let reach=vertical?3:2.7,planted=Math.min(0,top+7);

 // Ground the steps on the aim axis. The upper body may turn its back
 // during a cut without swapping the front and rear shoes.
 const dance=attack&&weapon===0&&!run;
 const ax=Math.cos(baseD*Math.PI/4),ay=Math.sin(baseD*Math.PI/4);
 const facing=ax<-.01?-1:1,straight=Math.abs(ax)<.01;
 if(run&&cycle){
   const {first,other,spring,roll,swish,fast}=cycle;
   const side=baseD>=3&&baseD<=5?-1:1,view=[0,1,2,1,0,3,4,3][baseD];
   const across=Math.abs(ax*dy-ay*dx),crossing=across*across;
   // The knees stay in lanes under the pelvis. A side-step opens and
   // closes the stance without crossing the shins in the front view.
   for(const k of [-1,1]){
     const {along,lift,knee,toe}=k===1?first:other;
     const lane=-k*ay*(2.72+.33*crossing);
     const standing=Math.abs(ay)>.01?-k*Math.sign(ay)*3:k*2.7;
     const opening=1-.75*crossing*Math.abs(ay);
     const stepX=clip(dx*along*opening+lane,-5.85,5.85);
     const xx=mix(standing,stepX,weight)+x*(1-weight);
     const deep=clip(-dy*along*.24,0,1);
     const yy=-weight*(lift+.48*deep);
     const leg=[Math.round(xx),Math.round(yy)];
     const raised=lift*weight>.63;
     const shoe=raised?'Lift':straight?'Foot':xx*side>=0?'Toe':'Heel';
     const z=k*ax+ay*along*.28;
     const fold=knee*(1.34+.43*fast)*weight;
     const joint=[mix(x,xx,.48)+ax*fold, mix(y,yy,.53)-.26*fold];
     if(bone){bone(hip,joint,'thigh');bone(joint,leg,'shin')}
     // Show one extra boot row when the ankle leaves the hem in profile.
     const boot=1+weight*clip((Math.abs(xx)-2.8)*.38,0,.57);
     put(z>0?1.84:1.61,'skirt'+shoe,[leg[0],leg[1]+1],side,side*toe*weight*19,1,boot)
   }
   // Lift the trailing folds just after toe-off. Keep the hem attached
   // to the belt through the two compression and rise cycles.
   cloth=['Side','Quarter','Front','Away','North'][view];
   const trail=Math.sin(phase-.4);
   if(weight>.29){
     if(straight)cloth=ay>0?'Toward':'Behind';
     else if(view===0)cloth=Math.abs(trail)<.4?'Pass':trail>0?'Drive':'Reach';
     else if(view===1)cloth=Math.abs(trail)<.34?'Gather':trail>0?'Near':'Far';
     else cloth=Math.abs(trail)<.34?'Fold':trail>0?'Wake':'Return';
   }
   const flow=(dx*(2.2+fast*1.2)+swish*dx*3.45+dy*roll*4.2)*weight;
   // The last skirt row is an extra pleat beyond its six-row body.
   // Let it clear the toes at mid-stance and follow the heels in flight.
   const span=clip((-top+1-weight*(1.33+.7*spring))*6/7,4.67,7);
   put(2.25,'skirt'+cloth,[x,top],straight&&trail<0&&weight>.29?-1:side,clip(angle+flow,-9,9),1,span/6);
   return
 }
 let front=0,rear=0,heel=0,follow=0;
 if(dance){
   const f=u*stages[0][move].frames;
   // Tick, lead/trailing shoe offsets, lead/trailing heel lift, hem angle.
   // Hold the take-off foot through the rise and let the other foot land first.
   const keys=move===0?[
     [0,0,0,0,0,0],[2,-.7,.2,.7,0,-2],[5,-2.25,.6,2.05,0,-5],
     [7,-1.4,.5,1.12,0,-1],[9,-.4,0,0,0,3],
     [12,-.25,-1.7,0,1.25,5],[14,-.6,-1.7,.2,0,2],
     [16,1.7,-1.35,1.9,0,-4],[17,2.45,-1.18,.86,.8,-6],
     [18,2.25,-1.1,0,1.65,-4],[20,1.23,.75,0,1.25,3],
     [22,.65,1.4,0,0,5],[25,-.5,.7,1.05,0,2],
     [28,-.12,0,0,0,0],[29,0,0,0,0,0],[34,-.74,0,.78,0,-2],[39,0,0,0,0,0]
   ]:move===1?[
     [0,0,0,0,0,0],[2,-.67,-.7,.55,0,2],[3,.55,-.9,1.55,0,0],
     [4,2.22,-1.2,.82,.45,-4],[5,2.45,-1.5,0,1.5,-6],
     [7,1.16,.45,0,.85,-2],[9,.84,1,0,0,3],
     [12,-.35,.48,.95,0,2],[15,0,0,0,0,0],[19,.32,-.6,0,.75,-2],[23,0,0,0,0,0]
   ]:[
     [0,0,0,0,0,0],[3,-1.56,.25,1.4,0,-2],[6,-.92,-.35,0,.5,3],
     [8,-.4,-1.7,0,0,5],[10,2.14,-1.42,1.52,.5,-5],
     [11,2.46,-1.58,0,1.32,-6],[13,1.18,.81,0,.62,2],
     [14,.62,1.38,0,0,4],[16,1.47,-.3,.95,0,1],[17,2.1,-1.04,0,1.48,-4],
     [20,.54,1.46,0,.63,2],[22,.29,1.33,0,0,4],[25,-.7,.47,.88,0,2],
     [28,-1.63,0,0,0,-4],[30,-1.12,1.35,0,1.65,-6],
     [32,.32,1.75,1.18,.15,-1],[34,.74,.68,.45,0,4],[37,0,0,0,0,1],[39,0,0,0,0,0]
   ];
   const cue=step(keys,f);
   [,front,rear,heel,follow]=cue;
   const turn=move===2&&f>=28&&f<34;
   const lunge=move===0?f>=15&&f<22:move===1?f>=3&&f<9:f>=9&&f<21;
   const stage=move===0&&f>=2&&f<9;
   planted=Math.min(0,top+8);
   angle+=cue[5]*facing*(straight?.48:1);
   reach=straight?3:2.7;
   if(top<=-8){cloth='Fall';depth=7}
   else if(top>=-4){cloth=top>=-3?'Ground':'Press';depth=top>=-3?4:5;origin=Math.min(top,-4)}
   else if(turn||lunge||stage){
     cloth=straight?(ay>0?'Toward':'Behind'):turn?'Sweep':lunge?'Fan':'Pass';
     dir=straight?1:facing;
   }
 }else if(run&&weight>.15){
   const sw=Math.sin(phase-.43),step=Math.floor(((u+.015)%1+1)%1*8);
   if(weight>.32){
     if(v===0)cloth=['Gather','Pass','Drive','Reach','Fold','Near','Reach','Pass'][step];
     if(v===1)cloth=Math.abs(sw)<.28?'Gather':sw>0?'Near':'Far';
     if(v===3)cloth=Math.abs(sw)<.28?'Fold':sw>0?'Wake':'Return';
     if(vertical&&Math.abs(sw)>.25){cloth=v===2?'Toward':'Behind';dir=sw>0?1:-1}
   }
   angle+=weight*(vertical?-sw*7:s*(1.6+4.7*Math.sin(phase*2-.95)));
   reach=vertical?3:2.7+weight*(4.9*wave-2.7);
   if(stride>.72&&weight>.65)rise=1;
 }else if(attack){
   const strength=Math.sin(Math.PI*clip(u,0,1)),swing=clip(lean/3,-1,1),jump=top<-9;
   reach+=(vertical?1:1.7)*strength;
   const wheel=weapon===2&&move===2||weapon===1&&move===1;
   if(strength>.22){
     if(windup||swing<-.1){cloth='Fan';dir=-h}
     else if(wheel&&u>.35&&u<.86){cloth='Sweep';dir=u>.67?-h:h}
     else if(jump){cloth='Fall';depth=7}
     else if(strength>.58)cloth=vertical?(v===2?'Toward':'Behind'):'Fan';
   }
   if(top>=-4||slam){
     origin=Math.min(-4,top);
     if(top>=-3){cloth='Ground';depth=4}
     else {cloth='Press';depth=5}
   }
   if(!windup&&!slam)angle+=clip((sideways?s*swing:0)*5+Math.sin(phase)*strength*5,-6,6);
   
 }
 // With the upper edge tucked behind the sash the pivot stays registered to the hip.
 // Keep the bottom of the hem at most two rows above the planted shoe.
 const floor=Math.min(planted,origin+depth+1);
 // Gather the hem as a heel lifts, leaving the planted shoe visible.
 const gather=dance?Math.min(.85,2*Math.max(heel,follow)):0;
 const span=clip(floor-origin-rise-gather,Math.max(3,depth-(dance?2.25:1)),depth+1);
 const level=clip(angle+(attack?weight*Math.sin(gaitPhase*Math.PI*2)*7:0),-10,10);
 for(const k of [-1,1]){
   let toe=k*reach,sole=floor,key=vertical?'Foot':k*h===-1?'Heel':'Toe';
   if(dance){
     const leading=k===facing,advance=leading?front:rear,up=leading?heel:follow;
     const bias=straight?Math.max(0,-ay*(advance+(leading?1:-1))*.36):0;
     toe+=advance*ax;
     sole-=Math.round(Math.max(bias,up));
     key=up>.65?'Lift':straight?'Foot':leading?'Toe':'Heel';
   }else if(run){
     const raised=Math.max(0,k*lift)*weight;
     sole-=Math.round(raised*2.85+stride*weight*.37);
     toe+=dx*weight*.42;
     if(raised>.28)key='Lift';
     else if(!vertical)key=toe*h<0?'Heel':'Toe';
   }else if(attack&&top<-9&&k===-h){sole-=1;key='Lift'}
   if(attack&&weight>.045&&top>=-8){
     const t=gaitPhase*Math.PI*2;
     toe+=Math.sin(t)*gaitX*weight*(dance?2.3:4)*k;
     const lift=Math.max(0,k*Math.cos(t));
     sole-=Math.round((lift*3-gaitY*k*Math.sin(t))*weight);
     if(lift*weight>.31)key='Lift'
   }
   const footDir=dance?facing:h;
   if(dance)toe=clip(toe,-5.35,5.35);
   put(k===footDir?1.84:1.61,'skirt'+key,[x+Math.round(toe),sole+1],footDir);
 }
 put(2.25,'skirt'+cloth,[x,origin],dir,level,1,span/depth);
}
