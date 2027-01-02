// Floor coordinates are already projected. The stairs are a sloping strip in
// this plane, with a single opening at each end. Never infer height from y.
const RoofPath=(()=>{
 const rects={main:[0,0,344,218],north:[64,-92,284,0],south:[56,218,276,308],west:[-150,8,-8,118]};
 const ramps={north:[108,-21,240,0],south:[94,218,238,245]};
 // Only the level portions can support a pillar. The sloping links have
 // their own openings and the recessed areas to either side are off limits.
 const northDeck=rects.north.slice(),southDeck=rects.south.slice();
 northDeck[3]=ramps.north[1];southDeck[1]=ramps.south[3];
 const decks=[rects.main,northDeck,southDeck,rects.west];
 const X=u=>Rooftop.ox+u*Rooftop.S,Y=v=>Rooftop.oy+v*Rooftop.S;
 const slope=.30,top=x=>Y(150)+slope*(x-X(16));
 const meshes=new Map(),eps=1e-7;
 let prior=new WeakMap();
 // Inset the outer rails by the actor's footprint. Neighbouring cells still
 // share a complete edge at each opening. Their adjacency forms a tree.
 function mesh(radius){
   if(meshes.has(radius))return meshes.get(radius);
   const r=radius,d=r*EtherMoves.depth;
   const cells=[];
   function cell([l,t,h,b],parent,gate){
     const left=X(l)+r,right=X(h)-r,up=Y(t)+d,down=Y(b)-d;
     const c={left,right,up,down,parent,gate};cells.push(c);return c
   }
   const hall=cell(rects.main);
   const up=cell(ramps.north,hall,{x:X(174),y:hall.up});
   const north=cell(northDeck,up,{x:X(174),y:Y(-21)-d});
   up.up=north.down;up.down=hall.up;
   const down=cell(ramps.south,hall,{x:X(166),y:hall.down});
   const south=cell(southDeck,down,{x:X(166),y:Y(245)+d});
   down.up=hall.down;down.down=south.up;
   const stairs=cell([-116,0,0,0],hall,{x:hall.left,y:top(hall.left)+18*Rooftop.S});
   stairs.left=X(-116)-r;stairs.right=hall.left;
   const landing=cell([-150,8,-116,147],stairs,{x:stairs.left,y:top(stairs.left)+18*Rooftop.S});
   const west=cell(rects.west,landing,{x:landing.right,y:Y(90)});
   west.left=landing.right;
   // Each edge is the half-plane ax + by <= c. Use the very same edges
   // for swept knockbacks, clear lines of sight and enemy navigation.
   for(const c of cells){
     c.edges=[[-1,0,-c.left],[1,0,c.right]];
     if(c===stairs)c.edges.push([slope,-1,-top(0)-d],[-slope,1,top(0)+36*Rooftop.S-d]);
     else c.edges.push([0,-1,-c.up],[0,1,c.down]);
     if(c===west)c.edges.push([-slope,1,top(0)-d])
   }
   const result={cells,stairs,west,d};
   meshes.set(radius,result);return result
 }
 // Clip a segment to the connected union of the cells it crosses, starting
 // at the actor. Disjoint intersections beyond a gap cannot extend the walk.
 function fraction(m,a,dx,dy){
   let end=0,old;
   do{
     old=end;
     cells:for(const c of m.cells){
       let lo=0,hi=1;
       for(const [x,y,z] of c.edges){
         const space=z-x*a.x-y*a.y,rate=x*dx+y*dy;
         if(rate>eps)hi=Math.min(hi,space/rate);
         else if(rate< -eps)lo=Math.max(lo,space/rate);
         else if(space< -eps)continue cells;
         if(hi+eps<lo)continue cells
       }
       if(lo<=end+eps)end=Math.max(end,hi);
       if(end>=1-eps)return 1
     }
   }while(end>old);
   return end
 }
 function blocked(a,b,radius=0){
   // A tiny inset keeps the upper deck and the stairs on opposite sides of
   // their shared railing even for a ray without a physical footprint.
   return fraction(mesh(radius||.1),a,b.x-a.x,b.y-a.y)<1
 }
 function reach(v,c,s,length,radius){
   if(length<=0||!Number.isFinite(length))return length;
   return length*fraction(mesh(radius),v,c*length,s*EtherMoves.depth*length)
 }
 function nearest(m,v,from){
   let best=Infinity,point;
   for(const cell of m.cells){
     const x=cap(v.x,cell.left,cell.right);
     let y;
     if(cell===m.stairs)y=cap(v.y,top(x)+m.d,top(x)+36*Rooftop.S-m.d);
     else y=cap(v.y,cell.up,cell===m.west?Math.min(cell.down,top(x)-m.d):cell.down);
     const dist=(x-v.x)**2+(y-v.y)**2;
     if(dist>=best)continue;
     if(from&&from.cell!==cell&&fraction(m,from,x-from.x,y-from.y)<1)continue;
     point={x,y,cell};best=dist;
     if(best<eps)break
   }
   return point
 }
 function constrain(v,radius,origin){
   const m=mesh(radius),stairs=m.stairs;
   let from=origin?nearest(m,origin):prior.get(v);
   if(from&&EtherMoves.dist(from,v)>150)from=null; // Restart or explicit relocation.
   // Horizontal input follows each tread without needing to alternate keys.
   // Vertical input still gives full control over the width of the stairs.
   if(v===hero&&from&&Math.abs(v.y-from.y)<eps){
     const a=cap(from.x,stairs.left,stairs.right),b=cap(v.x,stairs.left,stairs.right);
     if(from.y>=top(a)+m.d-eps&&from.y<=top(a)+36*Rooftop.S-m.d+eps)v.y+=slope*(b-a)
   }
   const p=nearest(m,v,from);
   v.x=p.x;v.y=p.y;prior.set(v,p)
 }
 // Follow the furthest visible portal on the unique route between decks.
 // In the open, keep the normal combat behaviour (flank, guard, rush).
 function waypoint(v,target){
   const radius=Quarry.bodyRadius(v),m=mesh(radius);
   const end=nearest(m,target);
   if(!blocked(v,end,radius))return null;
   const start=nearest(m,v).cell,back=[];
   let a=start,b=end.cell;
   while(a!==b){
     if(m.cells.indexOf(a)>m.cells.indexOf(b)){back.push(a.gate);a=a.parent}
     else{
       if(!blocked(v,b.gate,radius))return b.gate;
       b=b.parent
     }
   }
   for(let i=back.length-1;i>=0;i--)if(!blocked(v,back[i],radius))return back[i];
   return null
 }
 // Keep drops and new arrivals on accessible ground. A wave can begin with
 // the player on a narrow landing or facing out across the perimeter.
 function inside(v,radius){
   const p=nearest(mesh(radius),v);
   return Math.abs(p.x-v.x)+Math.abs(p.y-v.y)<eps
 }
 function canPlant(p,radius){
   // Leave enough room between a pillar and the guardrail for a heavy.
   // Reserve a wide approach to both ends of the staircase, too.
   const margin=radius+72;
   return decks.some(([l,t,r,b])=>
     p.x>=X(l)+margin&&p.x<=X(r)-margin&&p.y>=Y(t)+margin&&p.y<=Y(b)-margin&&
     (p.x>X(64)||p.y<Y(88))&&p.x>X(-116)+margin)
 }
 function place(v,origin,others){
   prior.delete(v);
   const {dist,point,depth}=EtherMoves,r=Quarry.bodyRadius(v);
   const free=p=>inside(p,r)&&dist(origin,p)>=85&&!others.some(q=>dist(p,q)<84)
     &&!Quarry.pillars.some(q=>q.hp&&dist(p,q)<r+q.radius+6);
   if(free(v)&&!blocked(origin,v))return;
   const angle=Math.atan2((v.y-origin.y)/depth,v.x-origin.x);
   let fallback;
   for(const d of [224,160,98,300])for(let i=0;i<16;i++){
     const p=point(origin,angle+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8,d);
     if(!free(p))continue;
     fallback??=p;
     if(!blocked(origin,p)){Object.assign(v,p);return}
   }
   if(fallback)Object.assign(v,fallback)
 }
 function reset(){prior=new WeakMap()}
 return {rects,ramps,constrain,blocked,reach,waypoint,inside,canPlant,place,reset}
})();
