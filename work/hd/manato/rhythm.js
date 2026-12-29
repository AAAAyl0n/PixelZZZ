// Monotone Hermite interpolation for unevenly spaced animation keys.
// Preserve each reversal, and carry velocity across intermediate samples.
function heavySample(keys,f){
 let n=1;
 while(n<keys.length-1&&keys[n][0]<f)n++;
 const a=keys[n-1],b=keys[n],dt=b[0]-a[0],t=clamp((f-a[0])/dt);
 if(t<=0)return a;
 if(t>=1)return b;
 const tangent=(i,j)=>{
   if(i<1||i>=keys.length-1)return 0;
   const p=keys[i-1],q=keys[i],r=keys[i+1];
   const l=q[0]-p[0],h=r[0]-q[0],u=(q[j]-p[j])/l,v=(r[j]-q[j])/h;
   return u*v<=0?0:3*(l+h)/((2*h+l)/u+(h+2*l)/v);
 };
 return a.map((v,j)=>j?mix(v,b[j],smooth(t))+dt*t*(1-t)*((1-t)*tangent(n-1,j)-t*tangent(n,j)):f);
}
// Body channels are independent of the wrist curve. The fourth move
// drives its own asymmetric feet, open left arm and single-handed cuts.
const bodyTracks={
 cleave:[[0,0,0,0,0],[5,.7,-.3,.15,-.28],[12,.4,-1.23,.4,-.78],
 [18,-.85,-1.64,-.52,-1.07],[23,-.75,-1.5,-.5,-1.04],[26,-.45,-.95,-.65,-.8],
 [28,.44,1.1,.1,-.4],[30,2.65,3.3,1.32,.24],[32,3.42,3.65,1.72,.64],
 [34,3.17,3.24,1.42,.63],[38,1.36,1.2,.5,.4],[40,.9,.4,.12,.26],
 [46,.05,-.72,-.36,-.22],[51,.19,.12,.17,0],[56,0,0,0,0]],
 rise:[[0,.9,.4,.12,.26],[4,1.45,-.65,.36,.6],[9,2.58,-1.05,1.1,.98],
 [12,2.91,.86,1.37,1.12],[14,1.52,2.85,.32,.45],[16,-1.76,1.48,-.82,-.16],
 [19,-4.65,-.83,-1.28,-.62],[21,-4.93,-1.2,-1.21,-.81],[24,-3.47,-1.25,-.54,-.78],
 [27,-.09,-.81,.13,-.6],[28,.9,-.48,.5,-.54],[30,1.42,-.2,.35,-.32],
 [36,-.15,-.5,-.44,0],[41,.16,.05,.13,0],[44,0,0,0,0]],
 sweep:[[0,.9,-.48,.5,-.54],[2,1.42,-.82,.85,-.88],[7,1.3,-1.11,.32,-1.62],
 [10,2.29,-1.35,.63,-1.72],[12,1.84,.64,.72,-1.03],[14,1.08,2.86,.46,.07],
 [17,1.68,3.27,1,.93],[20,1.83,2.62,.78,1.34],[24,1.25,.82,.32,1.05],
 [29,.12,-.4,-.12,.32],[34,0,0,0,0],[40,.5,.35,.28,0],[47,-.34,-.54,-.17,0],
 [53,.25,.21,.16,0],[60,0,0,0,0],[72,0,0,0,0]],
 vault:[[0,0,0,0,0],[4,1.67,.85,.8,-.65],[7,3.64,2.32,1.84,-1.32],
 [9,3.05,1.86,1.02,-1.52],[11,.27,.53,.24,-1.21],
 [14,-3.6,-.58,-.63,-.35],[16,-5.55,-.2,-.52,.54],[19,-7.5,.56,.2,1.12],
 [21,-8.08,.34,-.23,.96],[23,-8.32,-.81,-.66,.28],[25,-8.03,-1.65,-.72,-.77],
 [29,-6.68,-1.91,-.43,-1.35],[32,-4.68,-.75,.32,-1.5],[35,-1.62,1.68,.8,-1.55],
 [37,1.36,3.24,1.28,-1.39],[40,3.86,4.43,1.74,-1.05],[44,3.66,4.1,1.44,-.9],
 [48,2.74,3.04,.98,-.78],[52,.82,1.17,.24,-.42],[56,-.33,-.6,-.35,-.06],
 [60,.28,.23,.15,0],[64,0,0,0,0]]
};
const heavyBook={};
for(const [kind,rows] of Object.entries(bodyTracks)){
 const old=book[kind];
 heavyBook[kind]=rows.map(([t,q,lean,nod,tw])=>[t,q,lean,nod,0,0,tw*38,0,tw]);
 Object.defineProperty(book,kind,{enumerable:true,get:()=>isManato()?heavyBook[kind]:old});
}
const oldSabre=stages[2];
const heavyStages=[
 action('cleave','沉身劈',40,7,[[30,3.2,0,119]],[[0,0],[13,-6],[23,-2],[26,1],[28,9],[30,32],[33,38],[40,33],[56,29]],907,heavyBook),
 action('rise','踏步上撩',28,6,[[14,1.6,2,111]],[[0,0],[6,4],[11,10],[14,26],[18,36],[23,38],[28,35],[44,31]],947,heavyBook),
 action('sweep','拧身横斩',34,6,[[14,2.25,3,121]],[[0,0],[6,-4],[10,-2],[12,5],[14,21],[17,29],[21,30],[31,14],[39,11],[72,10]],975,heavyBook),
 action('vault','腾身回斩',47,6,[[15,1.24,3,121],[24,2.1,2,124]],[[0,0],[7,-5],[10,0],[14,21],[21,36],[27,44],[36,51],[42,53],[55,49],[64,48]],1009,heavyBook)
];
heavyStages.forEach((s,i)=>{s.heavy=true;s.recover=[40,28,20,47][i]});
heavyStages[0].loopEntry=13;
Object.defineProperty(stages,2,{enumerable:true,get:()=>isManato()?heavyStages:oldSabre});
// Time at impact is shared by the hand, flight and planted feet.
// Delay the catch-up until the wrist is out of the cutting arc. No
// replacement of two high-speed frames by a single giant jump on hit.
const rebounds={
 rise:[[15.6,14],[16,14.27],[17,15.28],[18,15.96],[19,16.72],[20,17.58],[21,18.65],[24,22.63],[28,28],[33,33]],
 vault:[[26.1,24],[27,24.56],[28,25.01],[29,25.42],[30,26.04],[31,26.86],[33,28.74],[35,31.4],[40,38.53],[44,44],[48,48]]
};
function heavyTime(seq,f,mask){
 for(let i=0;i<seq.contacts.length;i++){
   const [h,hold]=seq.contacts[i],elapsed=f-h;
   if(!(mask&(1<<i))||elapsed<0)continue;
   if(elapsed<=hold)return h;
   if(seq.kind==='rise'&&f<28||seq.kind==='vault'&&i===1&&f<44)return heavySample(rebounds[seq.kind],f)[1];
   const until=seq.contacts[i+1]?.[0]??(seq.kind==='vault'?seq.frames:seq.link);
   const begin=Math.min(until-4,h+hold+(seq.kind==='cleave'?.55:3.25));
   if(f<until)return f-hold*(1-smooth((f-begin)/(until-begin)));
 }
 return f;
}
