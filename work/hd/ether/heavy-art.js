// Ether crystals and pressure front. All stamps share the enemy's pixel
// scale. Only the ground plane is foreshortened, never the vertical shards.
const HeavyArt=(()=>{
 const S=3.4,R=Math.round,clamp=t=>Math.min(1,Math.max(0,t));
 const light=Rival.charge;
 const ink={
   k:0x111020,b:0x212131,d:0x353545,l:0x59576b,e:0x90919a,
   f:light.b,g:light.g,j:light.o,n:light.l,a:light.y,w:light.h,
   mist:0xf7ffdc,grass:0xd8ff58,
   o:0x59630d,m:0xadb616,y:0xecff1d,h:0xffff96,t:0xf3bf47
 };
 function layer(w,h,cx,cy,emissive=false){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const ctx=c.getContext('2d'),image=ctx.createImageData(w,h),rgba=image.data;
   const mask=emissive?new Uint32Array(w*h):null;
   function pt(x,y,key,alpha=1){
     const u=cx+R(x),v=cy+R(y);
     if(u<0||v<0||u>=w||v>=h||alpha<=0)return;
     const i=4*(v*w+u),color=ink[key];
     if(mask)mask[i>>2]='fgjnaw'.includes(key)?0x1000000:0;
     rgba[i]=color>>16;rgba[i+1]=color>>8&255;rgba[i+2]=color&255;rgba[i+3]=255*alpha
   }
   function line(x,y,u,v,k,a=1){
     const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
     for(let i=0;i<=n;i++)pt(x+(u-x)*i/n,y+(v-y)*i/n,k,a)
   }
   function face(k,vertices,outline){
     let lo=Infinity,hi=-Infinity;
     for(let i=1;i<vertices.length;i+=2){lo=Math.min(lo,vertices[i]);hi=Math.max(hi,vertices[i])}
     for(let y=Math.ceil(lo);y<=hi;y++){
       let left=Infinity,right=-Infinity;
       for(let i=0,j=vertices.length-2;i<vertices.length;j=i,i+=2){
         const y0=vertices[i+1],y1=vertices[j+1];
         if(y0===y1||y<Math.min(y0,y1)||y>Math.max(y0,y1))continue;
         const u=vertices[i]+(vertices[j]-vertices[i])*(y-y0)/(y1-y0);
         left=Math.min(left,u);right=Math.max(right,u)
       }
       for(let x=R(left);x<=R(right);x++)pt(x,y,k)
     }
     if(outline)for(let i=0,j=vertices.length-2;i<vertices.length;j=i,i+=2)
       line(vertices[i],vertices[i+1],vertices[j],vertices[j+1],outline)
   }
   function blit(g,x,y,a=1,strength=0){
     if(mask)Rival.glow(rgba,w,h,strength,mask);
     ctx.putImageData(image,0,0);
     g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=clamp(a);
     g.translate(R(x),R(y));g.drawImage(c,-cx*S,-cy*S,w*S,h*S);g.restore()
   }
   return {pt,line,face,blit,clear:()=>{rgba.fill(0);if(mask)mask.fill(0)}}
 }
 let floorTile;
 const gems=[];
 // The pressure front is carried by the grass. Only broken glints of
 // air and a few lifted, tumbling blades are drawn above that surface.
 function pressure(g,s,fx){
   const {delay,duration}=HammerField.ring,depth=s.waveDepth;
   const t=s.age-delay;
   if(!fx||t<0||t>Math.max(HammerField.ring.fadeEnd,duration+.35))return;
   const {pt,line}=floorTile;
   const radius=HammerField.visualRadius(s.age);
   const rise=clamp(t/.048)*HammerField.rimGain(radius);
   // Glints travel only on exposed, energetic fragments of the front.
   for(let j=0;j<10;j++){
     const a=j*2.4+.16+.045*Math.sin(t*9+j);
     const q=HammerField.ray(s,Math.cos(a),Math.sin(a));
     const r=(radius+q.offset*clamp(radius/112))/S;
     const light=rise*HammerField.strength(q,s.age)*clamp(.44+.7*Math.cos(12*t+j*5));
     if(light<.015)continue;
     for(let n=-3;n<=3;n++){
       const f=a+n/(r+2),x=Math.cos(f),y=Math.sin(f);
       const exposed=HammerField.ray(s,x,y).open;
       pt(r*x,r*depth*y,'mist',exposed*.28*light*(1-Math.abs(n)*.25))
     }
   }
   for(let i=0;i<28;i++){
     const birth=duration*((i*11+3)%29)/29;
     const u=(t-birth)/(.204+.035*(i%5));
     if(u<0||u>=1)continue;
     const a=i*2.4+.53,vx=Math.cos(a),vy=Math.sin(a);
     const q=HammerField.ray(s,vx,vy);
     const lift=HammerField.strength(q,birth+delay)*(.4+.6*HammerField.rimGain(HammerField.radius(birth+delay)));
     if(lift<.08)continue;
     const d=HammerField.radius(birth+delay)/S+(6+i%7)*u*(1.8-.8*u);
     const h=(2.5+i%5)*4*u*(1-u)*Math.sqrt(lift);
     const x=R(vx*d),y=R(vy*d*depth-h);
     const spin=a+u*(i%2?-4:4),alpha=clamp(u*8)*(1-u*u)*.91*lift;
     const length=i%3===0?2:1;
     line(x,y,x+length*Math.cos(spin),y+length*Math.sin(spin),i%3?'o':'m',alpha);
     pt(x,y-1,i%2?'grass':'h',alpha*.8)
   }
   floorTile.blit(g,s.x,s.y)
 }
 function floor(g,s,fx){
   if(s.variant==='plain')return;
   floorTile??=layer(144,114,72,57);
   floorTile.clear();
   if(s.variant==='wave')return pressure(g,s,fx);
   const {pt,line}=floorTile;
   for(const p of s.line){
     const t=s.age-p.start;
     if(t<-.155||t>.43)continue;
     const x=R((p.x-s.x)/S),y=R((p.y-s.y)/S);
     const a=clamp((.43-t)/.15)*clamp((t+.155)/.1);
     // A rift races a little ahead of each eruption.
     for(let k=-7;k<=7;k++){
       const zig=((k+7)*3%5)-2;
       const u=R(x+s.ax*k-s.ay*zig),v=R(y+.78*(s.ay*k+s.ax*zig));
       pt(u,v+1,'k',a);pt(u,v,t<.04?'n':'g',a)
     }
     for(let i=-8;i<=8;i++){
       const h=R(3*Math.sqrt(1-(i/8)**2));
       for(let j=-h;j<=h;j++)pt(x+i,y+j,'k',a*(t<0?.46:.75));
       if(t<.08)pt(x+i,y+(i%3===0?0:1),t<0?'j':'a',a);
       if(t<.08&&i%3===0)pt(x+i,y+h,'n',a)
     }
     if(fx&&t<.07){
       line(x-4,y+1,x-8,y+4,'g',a);
       line(x+5,y,x+9,y-2,'n',a)
     }
   }
   floorTile.blit(g,s.x,s.y)
 }
 function crystal(g,s,p,t,fx,opacity=1){
   const i=p.index;
   // All four shards can be visible in the same composite.
   const gemTile=gems[i]??=layer(50,50,25,39,true);
   gemTile.clear();
   const {face,pt,line}=gemTile;
   const fade=clamp((.40-t)/.105);
   const burst=clamp((t+.005)/.066);
   const lift=(1-(1-burst)**3)*(1-.11*clamp((t-.068)/.07))*(1-clamp((t-.176)/.22)**1.65);
   const side=s.ax<-.01?-1:s.ax>.01?1:(i%2?-1:1);
   // Each cluster has a dark armour shell over a bright split crystal.
   // The longest facet leans along the locked strike direction.
   function shard(x,y,h,w,tilt,main){
     h=R(h*lift*(1-.14*s.ay));if(h<2)return;
     const a=x+R(tilt*lift),b=y-h;
     const left=x-w,right=x+w,k=R(x+(a-x)*.5),v=R(y-.43*h);
     const z=R(y-.32*h);
     face('b',[left,y,left-1,z,a,b,right+1,v,right,y,x,y+2],'k');
     face('l',[left,y,left,z,a,b+2,k,v,x,y]);
     face('f',[x,y,k,v,a,b+2,right,v,right-1,y]);
     face(main?'j':'g',[left+1,z,a,b+1,k+1,v,x,y-1]);
     face(main?'n':'j',[left+1,z,a,b+1,k,v]);
     face(main?'a':'n',[a,b+2,k+1,v,right-1,v+1]);
     face('g',[x,y-1,k+1,v,right-1,v+1]);
     if(main){
       face('j',[k,v,right-1,v+1,x,y-1]);
       face('f',[x,y-1,right-2,z,right-1,v+2]);
       line(k,v,x,y-2,'n')
     }
     line(a,b+1,k,v-1,main?'w':'a');
     face('d',[left,y,left-1,z,left+2,z+1,x,y+1],'k');
     face('b',[right,y,right+1,v+1,right-2,z+2,x+1,y+1],'k');
     line(left+1,z+2,x-1,y,'l');
     pt(x,y-1,'j');pt(x,y,'n');
     if(t<.075)line(a,b+1,left+1,z,'w')
   }
   const lean=s.ax*(7+i*.65);
   shard(-side*4,-1,12+i,3,lean*.48-side*4,false);
   shard(side*5,0,15+(i%2)*3,3,lean*.6+side*4,false);
   shard(0,0,[19,23,21,26][i],5,lean+side*(i%2?1:-1),true);
   shard(-side*3,2,8+i%3,2,-side*3,false);
   if(fx){
     for(let k=0;k<9;k++){
       const u=clamp((t-(k%3)*.013)/(.172+.027*(k%4)));
       if(u===0||u===1)continue;
       const x=R((k%2?-1:1)*(4+(k%5+5)*u)+s.ax*u*5);
       const y=R(3-(10+k%4*2.5)*4*u*(1-u));
       pt(x,y,'k');pt(x,y-1,k%2?'a':'g');
       if(k%3===0){pt(x+1,y,'b');pt(x+1,y-1,'j')}
     }
   }
   gemTile.blit(g,p.x,p.y,fade*opacity,fx?(.88+.12*clamp(1-t/.16))*fade:0)
 }
 // Wind drawn into the attacker identifies a charged strike even when
 // the optional range overlay is off. Never outline the landing area here.
 function gather(g,v){
   const u=v.time/v.spec.start;
   if(u<.21||u>=1)return;
   floorTile??=layer(144,114,72,57);
   floorTile.clear();
   for(let i=0;i<16;i++){
     const k=((u-.21)*2.7+i*.37)%1;
     const sign=i%2?1:-1,x=sign*(28-21*k),y=-8-i%7*3-8*k;
     const a=.83*Math.sin(Math.PI*k);
     floorTile.line(x,y,x+sign*(1+i%4),y+1,'mist',a);
     floorTile.pt(x,y+1,'d',a*.6)
   }
   floorTile.blit(g,v.x,v.y-(v.lift||0))
 }
 return {floor,crystal,gather}
})();
