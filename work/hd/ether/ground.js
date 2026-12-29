const GroundSlam=(()=>{
 'use strict';
 // Small pieces of severed grass share the character's pixel grid.
 // The meadow renders everything still attached to a root.
 const S=3.4,W=82,H=54,X=41,Y=34,R=Math.round;
 let tile,c;
 const sun=['#505723','#869121','#bdc935','#e3e963','#ffffad'];
 const shade=['#363e1d','#616d1c','#8c9e27','#bfc842','#e3e581'];
 // Angle, distance, height, release, spin and length, stable when paused.
 const leaves=Array.from({length:24},(_,i)=>{
   const a=i*2.39996+.28;
   return {dx:Math.cos(a),dy:Math.sin(a),distance:13+(i*7%15),peak:5+i*11%12,
     delay:(i*7%11)*.004,spin:(i%2?1:-1)*(2.2+i%5),length:1+(i%4===0?2:i%3?1:0)}
 });
 const cap=n=>Math.min(1,Math.max(0,n));
 function draw(g,x,y,age,heavy=false,front=false,light=.65){
   if(age<0||age>.82)return;
   if(!tile){
     tile=document.createElement('canvas');tile.width=W;tile.height=H;
     c=tile.getContext('2d')
   }
   c.clearRect(0,0,W,H);
   const scale=heavy?1.12:.76;
   function dot(u,v,key,alpha,palette=sun){
     c.globalAlpha=cap(alpha);c.fillStyle=palette[key];
     c.fillRect(X+R(u),Y+R(v),1,1)
   }
   // Brief glancing highlights through the grass at contact, with no
   // outline left on the floor after the first few frames.
   if(front&&age<.076){
     const u=age/.076,a=1-u*u;
     for(const side of [-1,1]){
       for(let j=0;j<3;j++){
         const r=(1+u*8+j*3)*scale;
         for(let k=0;k<(heavy?6:4);k++){
           const z=(k*.58+j*1.4)*(.55+u);
           dot(side*(r+k),1-z,k<3?4:3,a*(1-k*.09));
           if(k<3)dot(side*(r+k),2-z,2,a*.9)
         }
       }
     }
   }
   for(let i=0;i<(heavy?24:13);i++){
     const b=leaves[i],t=age-b.delay;
     if(t<0||(b.dy>0)!==front)continue;
     const h=b.peak*scale,flight=Math.sqrt(h/91),u=cap(t/flight);
     const rest=t-flight;
     if(rest>.24)continue;
     const alpha=1-cap((rest+.03)/.26);
     const r=scale*b.distance*(.31+.69*u*(1.76-.76*u));
     const bounce=rest>0?1.3*Math.sin(cap(rest/.095)*Math.PI):0;
     const v=r*b.dy*.48,up=4*h*u*(1-u)+bounce;
     const px=R(r*b.dx+1.3*Math.sin(6*u+i)*u),py=R(v-up);
     const a=b.spin*u+i*.75,tx=Math.cos(a),ty=Math.sin(a);
     const palette=light>.53||i%4===0?sun:shade;
     if(up>1)dot(px,R(v),0,.32*alpha,palette);
     for(let k=0;k<=b.length;k++){
       const kx=px+tx*k,ky=py+ty*k;
       if(k<b.length&&b.length>1)dot(kx,ky+1,0,.78*alpha,palette);
       dot(kx,ky,k===b.length?3+(i%4===1?1:0):k===0?1:2,alpha,palette)
     }
   }
   g.save();g.imageSmoothingEnabled=false;
   g.translate(R(x),R(y));g.drawImage(tile,-X*S,-Y*S,W*S,H*S);g.restore()
 }
 return {draw}
})();
