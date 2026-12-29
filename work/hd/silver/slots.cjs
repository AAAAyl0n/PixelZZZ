// Widen into transparent gutters. The on-sheet pixel of every old anchor
// stays fixed, so importing a legacy PNG never shifts artwork by a texel.
const base=structuredClone(require('../kit/parts.json'));
const map=structuredClone(require('../kit/parts-map.json'));
for(const [id,left] of [['bodyF',0],['bodyA',1]]){
 const p=base[id],v=[];
 for(let i=0;i<p.h;i++){
   const row=p.v.slice(i*p.w,(i+1)*p.w);
   if(left)row.unshift(0);else row.push(0);
   v.push(...row)
 }
 p.w+=1;p.p[0]+=left;p.v=v;
 const m=map[id];m.rect[0]-=left;m.rect[2]+=1;m.pivot[0]+=left
}
module.exports={base,map};
