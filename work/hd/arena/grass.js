const Turf=(()=>{
'use strict';
// A 105 x 44 colour chart sets the fall of sunlight. All blades are grown
// from seed, depth sorted and independently bent by the current wind.
const chart=atob('{{field/grass.rgb}}'),N=1024,M=N-1,K=N*N;
const {max,min,abs,floor,round,sin}=Math;
const mix=(a,b,u)=>a+(b-a)*u,cut=(a,b=0,c=1)=>min(c,max(b,a)),smooth=u=>(u=cut(u),u*u*(3-2*u));
let seed=85013;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
function noise(n){
 const map=Float32Array.from({length:n*n},()=>rand()*2-1),mask=n-1;
 return (x,y)=>{
   x*=n/N;y*=n/N;
   let i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j),a=i&mask,b=(i+1)&mask,c=(j&mask)*n,d=((j+1)&mask)*n;
   return mix(mix(map[c+a],map[c+b],u),mix(map[d+a],map[d+b],u),v)
 }
}
let sky=noise(8),cloud=noise(16),hue=noise(32),turb=noise(64),tips=noise(128);
const index=(x,y)=>(x&M)+((y&M)<<10),pack=(r,g,b)=>0xff000000|(cut(r,0,255)|0)|(cut(g,0,255)<<8)|(cut(b,0,255)<<16);
const base=new Uint32Array(K),sun=new Uint8Array(K);
function sample(x,y){
 let u=cut(x/6-.5,0,103.999),v=cut(y/6-.5,0,42.999),i=floor(u),j=floor(v),a=u-i,b=v-j,s=3*(i+j*105);
 const c=k=>mix(mix(chart.charCodeAt(s+k),chart.charCodeAt(s+k+3),a),mix(chart.charCodeAt(s+k+315),chart.charCodeAt(s+k+318),a),b);
 return [c(0),c(1),c(2)]
}
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 let i=index(x,y),c=hue(x,y),a=turb(x,y),b=tips(x,y);
 let f=.88*sky(x,y)+.39*cloud(x,y)+.13*c+.07*a+.05*b;
 let u=smooth(.5+f*2.25);
 let g=90+u*101+c*(7+17*u)+a*(4+6*u)+f*9;
 let r=g-(6+u*(4-7*c)),bl=44+u*31+4*f+3*c;
 let rx=x>824?x-N:x,ry=y>644?y-N:y;
 let weight=smooth(1+min(rx,ry,630-rx,264-ry)/88);
 if(weight>.001){
   let [R,G,B]=sample(rx,ry);
   let shift=(a*3+b*2.5)*(.36+smooth((G-100)/75)*.64);
   r=mix(r,R+shift,weight);g=mix(g,G+shift,weight);bl=mix(bl,B+shift*.31,weight)
 }
 base[i]=pack(r,g,bl);sun[i]=round(255*smooth((g-93)/83))
}
const count=147,span=25,total=N*count;
const bx=new Uint16Array(total),bend=new Float32Array(total),wide=new Uint8Array(total),col=new Uint32Array(total*span);
let height=new Uint8Array(total);
for(let y=0,k=0;y<N;y++)for(let j=0;j<count;j++,k++){
 let x=bx[k]=floor(rand()*N),c=base[index(x,y-6)],g=(c>>8)&255,r=c&255,b=(c>>16)&255;
 // Separate individual stems at the edge of a shadow. An average of
 // neighbours alone would turn the bright tips into a soft smudge.
 let north=base[index(x,y-14)]>>8&255,south=base[index(x,y+2)]>>8&255;
 let west=base[index(x-7,y-6)]>>8&255,east=base[index(x+7,y-6)]>>8&255;
 let edge=max(north,south,west,east)-min(north,south,west,east);
 let detail=smooth((edge-25)/63)*cut((g-(north+south+west+east)*.25)*.84+(g-143)*.14,-14,16);
 r+=detail;g+=detail;b+=detail*.31;
 let l=smooth((g-87)/60),t=turb(x,y);
 bend[k]=cloud(x,y)*2.1+t*1.43+tips(x,y)*.9+rand()*4.25-2.125;
 let tall=rand()<.17;
 let len=height[k]=max(4,min(span,5+rand()*10+rand()*3+3*t+(tall?5:0)));
 let width=wide[k]=rand()>.47?len*(.75+rand()*.25):0;
 let jitter=rand()*31-16,hot=38+rand()*41+(tall?14:0);
 let tint=rand()>.951&&l>.68;
 for(let z=0;z<len;z++){
  let p=z/(len-1);
  let peak=(jitter-16.4+hot*p*p*p)*(.158+.842*l);
  col[k*span+z]=pack(r+peak*1.11-(tint?12:0),g+peak,b+peak*.32+(tint?6:0))
 }
}
// Reuse root positions, pressure and wind for both terrains. Only the
// colour gradients and length of the grass depend on the stream atlas.
const meadow={base,sun,height,col,stride:span};
let shallows;
function streamBlades(){
 const {ground:base,light:sun,density}=Stream.floor;
 const stride=18,height=new Uint8Array(total),col=new Uint32Array(total*stride);
 for(let k=0;k<total;k++){
   const i=index(bx[k],floor(k/count)),d=density[i]/255;
   if(d<.16||rand()>d*.68)continue;
   const rgb=base[i],r=rgb&255,g=rgb>>8&255,b=rgb>>16&255;
   const h=sun[i]/255;
   const len=height[k]=min(stride,max(3,floor(meadow.height[k]*(.5+.68*d))));
   // Follow the light at the root up to the blade's shoulder. The tip
   // borrows some ground colour where the blade crosses into shade.
   for(let z=0;z<len;z++){
     const t=z/(len-1),v=-6+(11+6*h)*smooth(t);
     const under=base[index(bx[k],floor(k/count)-z)],f=.32*t;
     col[k*stride+z]=pack(mix(r,under&255,f)+v,mix(g,under>>8&255,f)+v,mix(b,under>>16&255,f)+v*.7)
   }
 }
 return {base,sun,height,col,stride}
}
const surface=document.createElement('canvas'),ctx=surface.getContext('2d',{alpha:false});
let data,bits,wave=new Float32Array(4096);

// Per visible texel retain the world depth of the actual blade that painted it.
// This lets a blade cross both shadow and hem with the same wind and lighting.

// Late layers reuse the grass rooted here. Movement and weapon impulses
// modify only individual stalks, never the finished scene.
let roots,viewX,viewY;
const crush=new Float32Array(total),part=new Float32Array(total),bent=[];
const gustX=new Float32Array(total),gustP=new Float32Array(total);
let lastT=-1,feet=[],waves=[];
function reset(){
 crush.fill(0);part.fill(0);gustX.fill(0);gustP.fill(0);
 bent.length=0;waves.length=0;feet=[];lastT=-1;loose.length=0;nextStep=0
}
// The arc is evaluated on the ground plane, leaving its roots fixed in world space.
// Each sample has an arrival time along the stroke and a damped recovery.
function slash(x,y,d,weapon,shape,t,hand=1,turn=false){
 const a=d*Math.PI/4,dx=Math.cos(a),dy=sin(a);
 if(Rooftop.enabled)return;
 const knife=weapon===1,heavy=weapon===2,reach=[94,67,107][weapon];
 const R=reach*1.3+9, duration=[.44,.335,.56][weapon],power=[1,.81,1.23][weapon];
 const hits=[];
 for(let by=floor((y-R*.78)*.5);by<(y+R*.78+20)*.5;by++){
   const row=(by&M)*count;
   for(let k=row;k<row+count;k++){
     const X=2*bx[k]-x;
     if(abs(X)>R)continue;
     const Y=(2*by-y-6)/.78,forward=X*dx+Y*dy,lateral=Y*dx-X*dy;
     const u=forward/reach,v=lateral/reach;
     let strength,lift,side,pause;
     if(shape===1){
       const offset=v-hand*(.06-.04*u);
       const width=(knife?.205:.18)+.09*cut(u);
       strength=smooth((u-.02)/.32)*smooth((1.25-u)/.37)*smooth(1-abs(offset)/width);
       lift=.86;side=offset/width*1.9+hand*.18;
       pause=.052*cut(u)
     }else if(shape===0){
       const across=lateral/(heavy?53:39),along=(u-.68)/.67;
       const dist=Math.sqrt(across*across+along*along);
       strength=smooth(1-dist*.94)*1.06;
       side=across*1.86;lift=.71+along*.89;
       pause=.074*dist
     }else{
       const radius=Math.sqrt(u*u+v*v),angle=Math.atan2(v,u);
       const arc=turn?2.44:shape===2?1.14:1.61;
       const width=shape===2?.44:.48;
       strength=smooth(1-abs(radius-.692)/width)*smooth((arc-abs(angle))/.46);
       if(strength<.01)continue;
       const along=u/radius,across=v/radius;
       side=.57*across+hand*along;lift=.55*along-hand*across;
       pause=(knife?.048:.078)*(.5+hand*angle/(2*arc))
     }
     if(strength<.025)continue;
     const weight=power*strength*(.91+.16*height[k]/20);
     const lateralBend=dx*lift-dy*side,depthBend=dy*lift+dx*side;
     const slant=lateralBend*9+Math.sign(lateralBend+.13*bend[k])*1.35;
     hits.push([k,t+pause-.012,weight*slant,weight*(.91+.21*depthBend),duration*(.91+height[k]*.009)])
   }
 }
 if(hits.length)scatter(x,y,dx,dy,knife?2:heavy?7:4,reach,t,shape,hand);
 if(hits.length)waves.push({hits,end:t+duration*1.18+.1})
}
function impulses(t){
 gustX.fill(0);gustP.fill(0);
 for(let i=waves.length-1;i>=0;i--){
   const wave=waves[i];
   if(t>wave.end){waves.splice(i,1);continue}
   for(let j=0;j<wave.hits.length;j++){
     const r=wave.hits[j],age=(t-r[1])/r[4];
     if(age<0||age>1)continue;
     const k=r[0],push=smooth(age/.122)*(1-smooth((age-.15)/.59));
     const rebound=smooth((age-.53)/.25)*(1-smooth((age-.78)/.22));
     gustX[k]+=r[2]*(push-.196*rebound);gustP[k]+=r[3]*(push+.048*rebound)
   }
 }
}
function tread(people,t,live){
 if(!live||lastT>t||lastT>=0&&t-lastT>.5)reset();
 const dt=t-lastT,decay=Math.exp(-7.7*max(0,dt));
 for(let z=bent.length-1;z>=0;z--){
   const k=bent[z];
   crush[k]*=decay;part[k]*=decay;
   if(crush[k]<.012){crush[k]=part[k]=0;bent[z]=bent[bent.length-1];bent.pop()}
 }
 for(let j=0;j<people.length;j++){
   const [cx,cy,dash]=people[j],X=cx*.5,Y=cy*.5;
   let old=feet[j],mx=old?X-old[0]:0,my=old?Y-old[1]:0,len=Math.sqrt(mx*mx+my*my);
   if(!live||!old||len>36||dt<.00002){mx=my=len=0}
   const speed=cut(len/(max(dt,.00001)*119)),dx=mx/(len||1),dy=my/(len||1);
   if(dash&&speed>.6&&t>=nextStep){scatter(cx,cy,dx,dy,2,25,t,4,1);nextStep=t+.043}
   const width=15.8+speed*(dash?9:6),depth=8.7+speed*(dash?7:4);
   const minY=floor(Y-depth-max(my,0)),maxY=Y+depth-min(my,0);
   for(let yy=minY;yy<=maxY;yy++){
     const row=(yy&M)*count;
     for(let k=row;k<row+count;k++){
       const rx=bx[k]-X,ry=yy-Y-.7;
       if(abs(rx)>width+abs(mx))continue;
       const u=cut(-(rx*dx+ry*dy),0,len);
       const sx=(rx+dx*u)/width,sy=(ry+dy*u)/depth;
       const amount=1-sx*sx-sy*sy;
       if(amount<=0)continue;
       const pressure=amount*amount*(1+speed*(dash?.95:.53));
       if(pressure<=crush[k])continue;
       if(!crush[k])bent.push(k);
       crush[k]=pressure;
       part[k]=pressure*(sx*10.5+1.1+speed*(dx*3.2+sx*5.3))
     }
   }
   feet[j]=[X,Y]
 }
 lastT=live?t:-1;
 if(live)impulses(t)
}
function strokePixel(rgb,amount,z,len){
 const m=amount*(.38-.23*z/len);
 const tip=z>=len-2?amount*21:0;
 const r=rgb&255,g=rgb>>8&255,b=rgb>>16&255;
 return pack(r*(1-m)+tip,g*(1-m*.89)+tip,b*(1-m*.66)+tip*.33)
}


// A handful of loose tips follow short ballistic paths, still behind the sprites.
const loose=[];
let nextStep=0;
function scatter(x,y,dx,dy,n,r,t,mode,side){
 let key=((x*97+y*31+t*2311)|0)>>>0;
 const random=()=>((key=Math.imul(key,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<n;i++){
   const towards=mode===4?-1:1;
   const radius=r*(.43+.39*random()),lateral=(random()-.5)*r*(mode===1?.23:mode===4?1.5:.67);
   const sx=x+towards*radius*dx-lateral*dy,sy=y+.78*(towards*radius*dy+lateral*dx);
   const a=mode===4?-.45:mode===3?.34:.75,b=mode===3?side:Math.sign(lateral)*(.48+random()*.51);
   const v=14+random()*21,seconds=(mode===4?.22:.31)+random()*.16;
   const k=index(round(sx/2),round(sy/2)-4);
   if(Stream.enabled&&Stream.floor.density[k]<48)continue;
   const c=(Stream.enabled?Stream.floor.ground:base)[k];
   const green=c>>8&255,bright=green<137||random()>.54;
   const value=bright?min(236,green+56):max(84,green*.55);
   loose.push({x:sx,y:sy,vx:(a*dx-b*dy)*v,vy:(a*dy+b*dx)*v*.78,
      start:t+random()*.046,life:seconds,angle:random()*6.28,rotation:(random()-.5)*9,
      color:pack(value*(bright?.98:.83),value,value*.37),light:pack(value*1.08,value+16,value*.47)})
 }
}
const airborne=0xffff;
function fly(t,w,h){
 for(let i=loose.length-1;i>=0;i--){
   const b=loose[i],u=(t-b.start)/b.life;
   if(u<0)continue;
   if(u>=1){loose.splice(i,1);continue}
   const angle=b.angle+b.rotation*u;
   const x=round((b.x+b.vx*u*(1.7-.7*u))*.5-viewX);
   const y=round((b.y+b.vy*u-7*(1-u)-690*b.life*b.life*u*(1-u))*.5-viewY);
   const size=u>.78?1:2;
   for(let j=0;j<=size;j++){
     const a=x+round(j*Math.cos(angle)),v=y+round(j*sin(angle));
     if(a>=0&&a<w&&v>=0&&v<h){bits[v*w+a]=j===size?b.light:b.color;roots[v*w+a]=airborne}
   }
 }
}

// WebKit can defer drawImage until after the caller has painted another
// actor's grass. Keep one reusable source per visible patch in this pass.
const fronts=[],fw=40,fh=19;
let nextFront=0;
function makeFront(){
 const front=document.createElement('canvas');
 front.width=fw;front.height=fh;
 const frontCtx=front.getContext('2d'),fragment=frontCtx.createImageData(fw,fh);
 return {front,frontCtx,fragment,pixels:new Uint32Array(fragment.data.buffer)}
}
function foreground(g,x,y,ox=0,oy=0,raised=null){
 if(Rooftop.enabled&&!mode)return;
 const X=(x+ox)/2,Y=(y+oy)/2;
 const left=floor(X)-20,top=floor(Y)-11;
 const sx=left-viewX,sy=top-viewY,w=surface.width,h=surface.height;
 if(sx>=w||sy>=h||sx+fw<=0||sy+fh<=0)return;
 const {front,frontCtx,fragment,pixels}=fronts[nextFront]??=makeFront();
 nextFront++;
 pixels.fill(0);
 for(let v=0;v<fh;v++){
   if(sy+v<0||sy+v>=h)continue;
   const dy=top+v+.5-Y;
   const rim=smooth((dy+8.55)/4.35)*smooth((7.2-dy)/4.2);
   if(rim<=0)continue;
   for(let u=0;u<fw;u++){
     if(sx+u<0||sx+u>=w)continue;
     const i=(sy+v)*w+sx+u,dx=left+u+.5-X;
     // Blend between adjacent root rows as a foot passes. Long stems behind the feet stay behind.
     const z=roots[i]+viewY-Y;
     if(roots[i]===airborne||z<1.6||abs(dx)>=17.8)continue;
     const inside=smooth((17.8-abs(dx))/7.4);
     let a=rim*inside*smooth((z-1.6)/3.25);
     if(raised){
       const ix=Hero.O+floor((dx*2+x-round(x))/3.4),iy=Hero.B+floor((dy*2+y-round(y))/3.4);
       if(raised[iy*Hero.W+ix])a*=.13+.42*smooth((dy+2.4)/3.7)
     }
     if(a<.008)continue;
     const rgb=bits[i],shade=1-.235*smooth((1-(dx*dx/282+(dy-.3)*(dy-.3)/84))*1.5);
     pixels[v*fw+u]=(round(a*255)<<24)|(round((rgb>>16&255)*shade)<<16)|(round((rgb>>8&255)*shade)<<8)|round((rgb&255)*shade)
   }
 }
 if(height===shallows?.height){
   // The blade that crosses a boot must occupy the same cell as its root.
   // Increasing source steps allow in-place compaction of the small patch.
   const S=StreamArt.step,l=Math.ceil(left*2/S-.5),t=Math.ceil(top*2/S-.5);
   const cols=Math.ceil((left+fw)*2/S-.5)-l,rows=Math.ceil((top+fh)*2/S-.5)-t;
   for(let v=0;v<rows;v++){
     const row=(floor((t+v+.5)*S/2)-top)*fw;
     for(let u=0;u<cols;u++)pixels[v*fw+u]=pixels[row+floor((l+u+.5)*S/2)-left]
   }
   frontCtx.putImageData(fragment,0,0);
   g.save();g.imageSmoothingEnabled=false;
   g.drawImage(front,0,0,cols,rows,l*S-ox,t*S-oy,cols*S,rows*S);
   g.restore();return
 }
 frontCtx.putImageData(fragment,0,0);
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';g.drawImage(front,left*2-ox,top*2-oy,fw*2,fh*2);g.restore()
}

// Keep the hot raster loop separate from the changing sets of enemy
// attacks. On WebKit a new effect could slow this entire loop for a frame.
function growBlades(x0,y0,w,h,t,{base,col,stride}){
 const wrap=x0&M;
 for(let j=0;j<h;j++){
   let row=((y0+j)&M)<<10;
   for(let x=0,i=j*w;x<w;x++,i++)bits[i]=base[row+((x+wrap)&M)]
 }
 for(let y=0;y<h+span;y++){
   const row=((y+y0)&M)*count;
   const drift=1.1*sin((y+y0)*.056+1.8*t)+.46*sin((y+y0)*.118-t*2.22);
   for(let k=row;k<row+count;k++){
    for(let x=(bx[k]-x0)&M;x<w;x+=N){
     const len=height[k];
     if(!len)continue;
     const d=max(0,y-h+1),end=min(len,y+1);
     const load=crush[k],hit=gustP[k];
     const wind=bend[k]+wave[x+y]+drift,width=wide[k];
     // Round offsets toward +infinity at ties, including leftward bends.
     // floor(x + .5) avoids a negative-zero result in this WebKit hot loop.
     if(load===0&&hit===0){
       const factor=wind/((len-1)*18);
       for(let z=d,i=(y-d)*w,s=k*stride+d;z<end;z++,i-=w,s++){
         // A gust can push a tip past the row edge. Keep it out of
         // neighbouring rows and avoid out-of-bounds stores in WebKit.
         const u=x+floor(.5+factor*z*(z*.61+len*.39));
         if(u<0||u>=w)continue;
         const xx=i+u;
         bits[xx]=col[s];roots[xx]=y;
         if(z<width&&u+1<w){bits[xx+1]=col[s];roots[xx+1]=y}
       }
     }else{
       const amt=cut(hit+load*.69),press=min(.75,load*.30+hit*.56);
       const lean=cut(part[k]+gustX[k],-len*.89,len*.89);
       const factor=(wind+lean*18/(len-1))/((len-1)*18);
       let prev=x;
       for(let z=d,s=k*stride+d;z<end;z++,s++){
         const xx=x+floor(.5+factor*z*(z*.61+len*.39)),yy=y-z+round(z*press);
         const color=strokePixel(col[s],amt,z,len);
         let a=min(prev,xx),b=max(prev,xx)+(z<width?1:0);
         if(xx>prev)a++;
         if(xx<prev)b--;
         a=max(0,a);b=min(w-1,b);
         if(yy<h)for(let u=a+yy*w;u<=b+yy*w;u++){
           bits[u]=color;roots[u]=y
         }
         prev=xx
       }
     }

    }
   }
 }
}

// Keep the pressure simulation on its existing 2-unit lattice. Sample it
// once at the centre of each art cell before it reaches the camera, so a
// pan cannot change the width of any stem, pebble or patch of foam.
const tiles=document.createElement('canvas'),tileCtx=tiles.getContext('2d',{alpha:false});
let tileData,tileBits,sampleX;
function streamSurface(g,left,top,W,H,w,x0,y0){
 const S=StreamArt.step,ox=floor(left/S),oy=floor(top/S);
 const cols=Math.ceil(W/S)+1,rows=Math.ceil(H/S)+1;
 if(!tileData||tiles.width!==cols||tiles.height!==rows){
   tiles.width=cols;tiles.height=rows;
   tileData=tileCtx.createImageData(cols,rows);
   tileBits=new Uint32Array(tileData.data.buffer);sampleX=new Int32Array(cols)
 }
 for(let x=0;x<cols;x++)sampleX[x]=floor((ox+x+.5)*S/2)-x0;
 for(let y=0,k=0;y<rows;y++){
   const offset=(floor((oy+y+.5)*S/2)-y0)*w;
   for(let x=0;x<cols;x++)tileBits[k++]=bits[offset+sampleX[x]]
 }
 tileCtx.putImageData(tileData,0,0);
 g.save();g.imageSmoothingEnabled=false;
 g.drawImage(tiles,ox*S-left,oy*S-top,cols*S,rows*S);
 g.restore()
}

function draw(g,left,top,W,H,t,people=[],live=true){
 nextFront=0;
 if(live&&Rooftop.enabled)return Rooftop.draw(g,left,top,W,H,t);
 const x0=floor(left/2)-16,y0=floor(top/2)-3,w=((W+1)>>1)+33,h=((H+1)>>1)+7;
 if(surface.width!==w||surface.height!==h||!bits){
   surface.width=w;surface.height=h;roots=new Uint16Array(w*h);data=ctx.createImageData(w,h);bits=new Uint32Array(data.data.buffer);
   if(wave.length<w+h+span+32)wave=new Float32Array(w+h+span+32)
 }

 for(let x=0;x<w+h+span+20;x++)wave[x]=1.9*sin((x+x0+y0)*.035-t*2.4)+.86*sin((x+x0+y0)*.074-t*3.26);
 viewX=x0;viewY=y0;roots.fill(0);
 const field=live&&Stream.enabled?(shallows??=streamBlades()):meadow;
 height=field.height;
 tread(people,t,live);
 growBlades(x0,y0,w,h,t,field);
 if(live&&loose.length)fly(t,w,h);
 if(field!==meadow)return streamSurface(g,left,top,W,H,w,x0,y0);
 ctx.putImageData(data,0,0);
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';g.drawImage(surface,x0*2-left,y0*2-top,w*2,h*2);g.restore()
}
// A ground line sits on the short turf. Taller stems in front interrupt
// it according to the *visible* height above each root, after wind, steps
// and pressure waves. Reuse the main pass's depth map; don't grow a second
// field or read pixels back from the game canvas.
const cover=document.createElement('canvas'),coverCtx=cover.getContext('2d');
const bladeAlpha=Uint32Array.from({length:span},(_,z)=>round(255*smooth((z-9)/8))<<24);
let veil,alpha;
function occludeGuides(g){
 if(Rooftop.enabled){g.clearRect(cam[0],cam[1],game.width/cam[2],game.height/cam[2]);return}
 const w=surface.width,h=surface.height;
 if(!veil||veil.width<w||veil.height<h){
   cover.width=max(cover.width,w);cover.height=max(cover.height,h);
   veil=coverCtx.createImageData(cover.width,cover.height);
   alpha=new Uint32Array(veil.data.buffer)
 }
 for(let y=0;y<h;y++){
   for(let x=0,i=y*w,j=y*veil.width;x<w;x++,i++,j++){
     const root=roots[i];
     alpha[j]=root===airborne?0xff000000:root>y?bladeAlpha[root-y]:0
   }
 }
 coverCtx.putImageData(veil,0,0,0,0,w,h);
 g.save();
 g.globalCompositeOperation='destination-in';
 g.imageSmoothingEnabled=true;
 g.drawImage(cover,0,0,w,h,viewX*2,viewY*2,w*2,h*2);
 g.restore()
}
function light(x,y){
 if(Rooftop.enabled)return Rooftop.light(x,y);
 x=round(x/2);y=round(y/2)-6;
 const atlas=Stream.enabled?Stream.floor.light:sun;
 let total=0;
 for(let j=-5;j<=5;j+=5)for(let i=-5;i<=5;i+=5)total+=atlas[index(x+i,y+j)];
 return total/2295
}
return {draw,light,foreground,occludeGuides,slash,reset}
})();
