// Combat-only lighting on the finished, depth-tested sprite. Read the
// unlit cells (including the editor's opaque black bit), never the canvas:
// the same contour survives a camera zoom, mirror or change of costume.
const Pigment=(()=>{
 const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t;
 const rgb=(r,g,b)=>Math.round(Math.min(255,r))<<16|
   Math.round(Math.min(255,g))<<8|Math.round(Math.min(255,b));

 // Use the adjoining material, not a fixed "head rectangle". This also
 // follows the scarf, a raised blade and hand-edited tufts of hair.
 function rim(pix,i,w,enemy){
   let near=0,value=0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const c=pix[i+dy*w+dx],v=(c>>16&255)+(c>>8&255)+(c&255);
     if(v>value){near=c;value=v}
   }
   const r=near>>16&255,g=near>>8&255,b=near&255;
   if(!enemy&&r>g*1.34&&r>76)return 0x853b4c;
   if(!enemy&&r>164&&g>158&&b>155)return 0x79677b;
   if(g>104&&g>b*1.6)return 0x595637;
   return enemy?0x4f4763:0x514966
 }
 // Sample the light at the point where a ray through each part of the
 // fighter lands. Interpolate on a small lattice to avoid stepping at
 // a shadow edge. A raised hand and a planted boot can be lit differently.
 function probe(x,y,lift=0){
   const {sx,sy}=Rooftop.enabled?RoofProjection:FieldProjection;
   const n=5,field=new Float32Array(n*n);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const h=lift+j*40;
     field[j*n+i]=Turf.light(x+sx*h+(i-2)*36,y+sy*h)
   }
   return (dx,z)=>{
     const u=clamp(.5+dx/144)*4,v=clamp(z/160)*4;
     const a=Math.min(3,u|0),b=Math.min(3,v|0),k=a+b*n;
     return mix(mix(field[k],field[k+1],u-a),mix(field[k+n],field[k+n+1],u-a),v-b)
   }
 }
 // Palette keys for linework, independent of costume fills, pupils,
 // weapon steel and the dark aperture inside an ether crystal. 0x1000000
 // is the painter's opaque black, whereas zero is transparent.
 const heroInk=new Set([0x151624,0x18141e,0x191721,0x181622,0x171521,0x191725,0x171622,0x1000000]);
 const etherInk=new Set([0x13141b,0x191b1e,0x111020]);
 function brush(pix,w,ox,floor,sun=0,enemy=false,probe=null){
   const sky=clamp(sun),ink=enemy?etherInk:heroInk;
   return (i,c)=>{
     if(!ink.has(c))return c;
     const top=!pix[i-w],left=!pix[i-1];
     const outer=top||left||!pix[i+1]||!pix[i+w];
     // Interior lines divide materials. Leave the solid core of any
     // filled black area untouched, even when it shares a line colour.
     if(!outer&&ink.has(pix[i-w])&&ink.has(pix[i+w])&&ink.has(pix[i-1])&&ink.has(pix[i+1]))return c;
     const x=i%w,y=i/w|0;
     const sample=probe?mix(sky,probe(3.4*(x-ox),3.4*(floor-y)),.74):sky;
     const light=sample*(.84+.16*clamp((ox+8-x)/16));
     const m=rim(pix,i,w,enemy);
     const strength=outer?.43+.11*top+.05*left+.055*light:.25+.11*light;
     const k=strength*(y>=floor-1?.56:1);
     const warm=light*(.76+.15*top+.09*left);
     return rgb(mix(c>>16&255,(m>>16)*(.60+.37*warm),k),
       mix(c>>8&255,(m>>8&255)*(.67+.20*warm),k),
       mix(c&255,(m&255)*(.84-.11*warm),k))
   }
 }
 return {brush,probe}
})();
