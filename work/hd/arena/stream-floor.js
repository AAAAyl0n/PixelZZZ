// A periodic 3D height mesh, viewed down one fixed orthographic axis.
// The battle already stores projected footpoints. Rasterising the relief
// into that space keeps terrain, collision and grass on the same plane.
const StreamFloor=(()=>{
 const {abs,min,max,floor,round,sin,cos,sqrt,PI}=Math;
 const {period,local}=StreamArt;
 const N=1024,M=N-1,index=(x,y)=>(x&M)+((y&M)<<10);
 const limit=u=>max(0,min(1,u)),smooth=u=>(u=limit(u),u*u*(3-2*u));
 const rgb=(r,g,b)=>0xff000000|min(255,max(0,r|0))|(min(255,max(0,g|0))<<8)|(min(255,max(0,b|0))<<16);
 const mix=(a,b,t)=>a+(b-a)*t;
 const paint=(a,b,t)=>rgb(mix(a&255,b&255,t),mix(a>>8&255,b>>8&255,t),mix(a>>16&255,b>>16&255,t));
 const ramp=hex=>{
   const colors=hex.split(' ').map(c=>{const v=parseInt(c,16);return rgb(v>>16,v>>8&255,v&255)});
   return u=>{
     const k=limit(u)*(colors.length-1),i=min(colors.length-2,floor(k));
     return paint(colors[i],colors[i+1],k-i)
   }
 };
 const sedge=ramp('0b1923 13272b 243b38 3b4c3b 545e3e 6b764b 888e56 b3ae75 ddc58b');
 const clay=ramp('0c1923 232c2b 403d33 594433 7b5735 996d44 b58f5e d3b07b');
 const stream=ramp('06101f 081f30 093247 0c465a 105f70 167987 268e91 42a39a 6ab7a4 89c5ab');
 function randomField(n,seed){
   const a=Float32Array.from({length:n*n},()=>{
     seed=Math.imul(seed,1664525)+1013904223|0;
     return (seed>>>0)/2147483648-1
   });
   const m=n-1;
   return (x,y)=>{
     x*=n/period;y*=n/period;
     const i=floor(x),j=floor(y),u=x-i,v=y-j,l=i&m,r=(i+1)&m,t=(j&m)*n,b=((j+1)&m)*n;
     return mix(mix(a[t+l],a[t+r],u),mix(a[b+l],a[b+r],u),v)
   }
 }
 const fern=randomField(8,73),lobe=randomField(16,210),patch=randomField(32,317),brush=randomField(64,125),dot=randomField(256,213);
 function channel(x){
   const a=(x-655)*PI/1024;
   return 354+304*sin(a)-78*sin(2*a)+16*sin(3*a)-11*cos(5*a)
 }
 function bank(x,side){
   const a=x*PI/1024;
   return channel(x)+side*(183+19*sin(2*a+side)+10*sin(7*a-2*side)+8*cos(16*a+side)+4*sin(45*a+side))
 }
 function relief(x,y){
   const dy=local(y-channel(x)),side=dy<0?-1:1;
   const d=(dy+channel(x)-bank(x,side))*side+13*brush(x,y)+4*dot(x,y);
   const wide=smooth(d/230),ripple=3*patch(x,y)+2*brush(x,y);
   const terrace=8*smooth((d+6)/21)+14*smooth((d-14)/118);
   const bed=-25*smooth(-d/90)-10*smooth(-d/190);
   return terrace+bed+ripple*(1-wide)+wide*(43+29*lobe(x,y)+9*patch(x,y))
 }
 // Model coordinates (x,y,z) project to (x, depth*y - vertical*z).
 // Compute lighting from face normals in physical, unprojected units.
 function mesh(){
   const D=8,cols=period/D,stride=cols+1;
   const depth=FieldProjection.depth,vertical=sqrt(1-depth*depth);
   const count=stride*stride,vertices=new Float32Array(count*3);
   for(let j=0;j<=cols;j++)for(let i=0;i<=cols;i++){
     const k=3*(j*stride+i),x=i*D,y=j*D;
     vertices[k]=x;vertices[k+1]=y/depth;vertices[k+2]=relief(x,y)
   }
   const surface=new Float32Array(N*N).fill(-Infinity),diffuse=new Float32Array(N*N);
   const screenY=i=>vertices[i+1]*depth-vertices[i+2]*vertical;
   function triangle(i,j,k){
     const x=vertices[i],y=screenY(i),z=vertices[i+2];
     const ax=vertices[j]-x,ay=screenY(j)-y,az=vertices[j+2]-z;
     const bx=vertices[k]-x,by=screenY(k)-y,bz=vertices[k+2]-z;
     const det=ax*by-bx*ay;
     if(det<=1e-6)return;
     const u=vertices[j+1]-vertices[i+1],v=vertices[k+1]-vertices[i+1];
     const nx=u*bz-az*v,ny=az*bx-ax*bz,nz=ax*v-u*bx;
     const light=(nx*.40-ny*.55+nz*.73)/sqrt(nx*nx+ny*ny+nz*nz);
     const top=floor(min(y,y+ay,y+by)/2),bottom=max(y,y+ay,y+by)/2;
     for(let b=top;b<bottom;b++)for(let a=x/2;a<(x+D)/2;a++){
       const q=a*2+1-x,r=b*2+1-y;
       const m=(q*by-r*bx)/det,n=(ax*r-ay*q)/det;
       if(m<-.0001||n<-.0001||m+n>1.0001)continue;
       const h=z+az*m+bz*n,at=index(a,b);
       if(h<surface[at])continue;
       surface[at]=h;diffuse[at]=light
     }
   }
   for(let j=0;j<cols;j++)for(let i=0;i<cols;i++){
     const k=3*(j*stride+i),b=k+3*stride;
     triangle(k,k+3,b+3);triangle(k,b+3,b)
   }
   return {surface,diffuse}
 }
 function generate(){
   const {surface,diffuse}=mesh();
   const ground=new Uint32Array(N*N),light=new Uint8Array(N*N),density=new Uint8Array(N*N),water=new Uint8Array(N*N);
   // The strongest pool of light grazes the north bank. The tree line
   // breaks it into smaller patches on the water and the far slope.
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
     const k=index(i,j),x=2*i,y=2*j,z=surface[k];
     const a=fern(x,y),b=lobe(x,y),c=patch(x,y),d=brush(x,y);
     const X=local(x-721),Y=local(y-315),beam=local(X+192*sin(Y*PI/1024));
     const court=limit(1-(X*X/840000+Y*Y/520000));
     const shaft=limit(1-abs(beam)/384),breaks=.1*a+.078*b+.052*c+.018*d;
     const sun=limit(.32+.32*court+.36*shaft*shaft+breaks+.056*sin(6*PI*beam/1024)-.09*abs(Y)/670);
     const tex=.009*d;
     // Balance neighbouring face normals before shading. Keep the water
     // boundary and the elevations used for placement at full resolution.
     const nearby=diffuse[index(i-1,j)]+diffuse[index(i+1,j)]+diffuse[index(i,j-1)]+diffuse[index(i,j+1)];
     const normal=((4*diffuse[k]+nearby)/8-.73)*.17;
     let h=limit(sun+normal+.5*tex),color;
     if(z<0){
       // Transparent water at z=0. Deeper parts absorb more of the bed
       // pigment. Broken wavelets run along the river, never up the slope.
       const shallow=1-smooth(-z/31),edge=1-smooth(-z/9);
       const ripple=brush(x+57,y*4);
       const pool=limit(1-abs(local(x-400+116*sin(Y*PI/1024)))/420);
       h=limit(.70*sun+.145*pool+.09*shallow+.11*a+.055*b+.027*c+.32*tex+.013*ripple+normal*.18);
       color=stream(h);
       if(edge>0){
         color=paint(color,clay(sun*.71),edge*.72);
         const rim=smooth(1+z/1.9)*smooth((d-.08)/.42);
         if(rim)color=paint(color,0xffd2e5dd,rim*(.09+.21*sun))
       }
       water[k]=max(1,round(-z*6))
     }else{
       const cover=smooth((z-1.4+4*c+2*d)/11);
       const earth=clay(h*.9+.04*b+tex);
       const moss=smooth(.53+.64*b-.25*c);
       const turf=sedge(h*.74+.042*b+.032*c+.032);
       const pigment=rgb((turf&255)+12-21*moss,(turf>>8&255)+6*moss,(turf>>16&255)+13*moss-6);
       color=paint(earth,pigment,cover);
       density[k]=round(255*cover*smooth(.42+.22*b+.43*c+.23*d))
     }
     ground[k]=color;light[k]=round(h*255)
   }
   return {ground,light,density,water}
 }
 return {generate,index,bank,channel}
})();
