// The action viewer samples twenty frames per full left/right stride.
function silverRate(sprint=0){return 3+.75*clamp(sprint)}
function silverCycle(u,sprint){
 const fast=clamp(sprint),tau=2*Math.PI,wrap=x=>x-Math.floor(x);
 const travel=(266/3.4)*(1+.5*fast)/silverRate(fast);
 const support=.456-.107*fast,contact=(1-support)/2;
 const reach=.5*travel*support;
 const beat=2*tau*(u-contact);
 function foot(q){
   const local=wrap(q-contact),load=clamp(local/support);
   const pass=clamp((local-support)/(1-support)),a=Math.PI*pass;
   // Match the speed of the ground on both sides of contact. The knee
   // catches up after the heel folds; the toe opens ahead of touchdown.
   const along=pass===0?reach-travel*local:
     reach*(2*smooth(pass)-1)-travel*(1-support)*pass*(1-pass)*(1-2*pass);
   const lift=Math.sin(a)*(1+.37*Math.cos(a))*(2.15+fast*1.15);
   const knee=Math.sin(a)*(1-.42*Math.cos(a));
   const land=-16+4*fast,roll=23+12*fast,fold=44+18*fast;
   const toe=pass===0?land*(1-smooth(load/.26))+roll*smooth((load-.53)/.47):
     mix(roll,fold,smooth(pass/.235))-(fold+21)*smooth((pass-.235)/.546)
       +(land+21)*smooth((pass-.781)/.219);
   return {along,lift,knee,toe,pass,load};
 }
 return {fast,first:foot(u),other:foot(u+.5),spring:.5-.5*Math.cos(beat-.83),
   roll:Math.cos(tau*(u-.028)),swish:Math.sin(beat-1.28)};
}

// Each shoe is drawn on the original sprite grid. The first row sits on
// the ankle; the height difference determines how far the heel rises.
const silverTrainers=(()=>{
 const palette={'.':0,'#':0x151624,c:0x292937,d:0x414052,g:0x98c832,
      l:0xc5ef49,m:0x597c2c,w:0xdde2f1,b:0x979bae};
 function tile(cx,...lines){
   const w=Math.max(...lines.map(s=>s.length)),h=lines.length;
   return {w,h,p:[cx,0],v:[...lines.map(s=>s.padEnd(w,'.')).join('')].map(c=>palette[c])};
 }
 const near=[
   tile(2,'.#gl#','.#mwww#','#bdwwb#','.#ccc#'),
   null,
   tile(2,'#mgl#','#dgww#','.#cwww#','...#dd#'),
   tile(2,'#mgl#','#bgw#','.#dww#','..#cwb#','....##'),
   tile(2,'.#gl#','#bmg#','.#dw#','..#ww#','...#b#','....#'),
   tile(2,'.#gl#','#bdg#','#cdw#','.#cw#','..#wb#','...##')
 ];
 const far=near.map(t=>t&&{...t,v:t.v.map(c=>c===palette.l?palette.g:
   c===palette.g?palette.m:c===palette.w?palette.b:c===palette.b?palette.d:c)});
 const front=[
   tile(2,'#glg#','#bww#','.#cd#'),
   null, tile(2,'#glg#','#mbw#','.#bw#','.###'),
   tile(2,'#glg#','#dmg#','.#bw#','.###')
 ];
 const back=[
   tile(2,'#mgg#','#ddb#','.#c#'),
   null,tile(2,'#mgg#','#ddb#','.#cc#','.###'),
   tile(2,'#mgg#','#dcbd#','.#cc#','.#dd#','..##')
 ];
 return {near,far,front,back};
})();
function silverTrainer(id,pitch,ax,ay,near){
 const source=Parts[id];
 if(source.customSize||source.editedSilver)return null;
 const angle=Math.abs(ax)>.9?pitch:pitch*.86;
 const key=angle<-9?0:angle<10?1:angle<25?2:angle<38?3:angle<52?4:5;
 if(Math.abs(ax)<.1)return (ay>0?silverTrainers.front:silverTrainers.back)[Math.min(3,key)];
 if(key===1)return null;
 return (near?silverTrainers.near:silverTrainers.far)[key];
}
