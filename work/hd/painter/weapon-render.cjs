module.exports=function(patch,read){
 patch('const W=84,H=68,O=42,B=49,D=Math.PI/180;',`
const W=84,H=68,O=42,B=49,D=Math.PI/180;
${read('weapon-rig.js')}`);
 // Keep the previous weapon's deformation until the next grip has taken
 // over, without baking that deformation into the arm's length.
 patch(' const corr=motionEdit?', ' let corr=motionEdit?');
 patch(' const incoming=entry&&carryMix<1?1-smooth(carryMix):0;',` const incoming=entry&&carryMix<1?1-smooth(carryMix):0;
 if(incoming&&entry.bladeOffsets&&!rawRelease&&!StudioMotion.bypass){
   corr=corr.slice();
   for(let i=0;i<entry.bladeOffsets.length;i++)corr[14+i]=mix(corr[14+i],entry.bladeOffsets[i],incoming);
   for(const [j,angle] of (entry.rolls||[]).entries()){
     const delta=(angle-corr[18+j])%360;
     corr[18+j]+=incoming*(delta>180?delta-360:delta< -180?delta+360:delta);
   }
 }`);
 patch('const a=pose(p);return {two:a.two,',`const a=pose(p);return {
   rolls:a.blades.map(b=>b.roll),bladeOffsets:a.blades.flatMap(b=>[(b.scale-1)*100,b.bend]),two:a.two,`);
 patch('edgeRoll:a.edgeRoll,drawn:a.drawn','edgeRoll:a.nativeRoll,drawn:a.drawn');
 patch(' let direction,spacing;',` const nativeRoll=edgeRoll;
 if(linked)edgeRoll=projectedFace(nativeRoll,corr[18],d);
 let direction,spacing;`);
 // Keep any painted fingers on the original hand layer. Only replace a
 // baked weapon silhouette when its cross section actually changes.
 patch("   if(special==='high')put(steelZ,",`   if(corr[18+j]%360)special='';
   if(special==='high')put(steelZ,`);
 patch(' return {drawn:silverSword?dock.equipped:true,',` const blades=bladeRig(layers,bones,pair,corr,manato,linked,edgeRoll);
 if(!rawRelease&&(!silverSword||dock.equipped))placeWeapons(layers,bones,blades,StudioMotion.weaponDepth(act,f),manato,two);
 return {blades,nativeRoll,drawn:silverSword?dock.equipped:true,`);
 patch('const near=z>-.08&&!(Math.abs(px)<7.3&&py< -12);',
       'const near=bladeInkFront(a.blades[j],z>-.08&&!(Math.abs(px)<7.3&&py< -12));');
 patch('const facing=near>-.15&&!(Math.abs(u)<7.2&&v< -12&&v> -27);',
       'const facing=bladeInkFront(a.blades[0],near>-.15&&!(Math.abs(u)<7.2&&v< -12&&v> -27));');
 patch('napeCut,wrist,pixels,curve} of result.layers','napeCut,shape,wrist,pixels,curve} of result.layers');
 patch('  for(let j=Math.max(0,y-radius);j<Math.min(H,y+radius);j++){',`  if(shape)radius+=Math.ceil(shape.extra);
  for(let j=Math.max(0,y-radius);j<Math.min(H,y+radius);j++){`);
 patch('    if(curve){\n      // Inverse sample',`    if(shape){
      const along=(c*vx+s*vy)*flip;
      if(along>shape.hinge){
        const local=(shape.hinge+(along-shape.hinge)/shape.stretch)/sx;
        const u=clamp(along/shape.span),v=clamp((local-4)/20);
        const sag=shape.bend*u*u*(.52+.48*u)+(curve||0)*v*v*(.52+.48*v);
        const thickness=sy*(1+.035*Math.abs(curve||0)*4*v*(1-v));
        xx=Math.floor(local+cx+tie);
        yy=Math.floor((c*vy-s*vx-sag)/thickness+cy+tie);
      }
    }else if(curve){
      // Inverse sample`);
 // Keep the normal sprite allocation and hit-test mask small. A rotated
 // or elongated sword can exceed it, especially under the feet or in a vault.
 patch('function raster(opts){\n const raised=opts.grassMask?new Uint8Array(W*H):null;\n let result=pose(opts),pix=',`
const nativeGrid={W,H,O,B},wideGrid={W:160,H:152,O:80,B:91};
function raster(opts){
 const result=pose(opts);
 const wide=!opts.pickPart&&result.blades.some(b=>b.scale!==1||b.bend||
   Math.abs(b.tip[0])>38||b.tip[1]<-45||b.tip[1]>15)&&
   result.layers.some(l=>l.shape||l.tunedAngle);
 const grid=result.grid=wide?wideGrid:nativeGrid;
 const {W,H,O,B}=grid;
 const raised=opts.grassMask?new Uint8Array(W*H):null;
 let pix=`);
 patch('function manatoWake(p,body,rgba,raised){',`function manatoWake(p,body,rgba,raised){
 const {W,H,O,B}=body.grid;`);
 patch('const width=(p.move===0?4.6:3.6)*w;',`const rim=body.blades[0];
       const width=(p.move===0?4.6:3.6)*w*(.55+.45*Math.abs(rim.rollCos));`);
 patch('const level=r<width*.22?3:r<width*.59?4:r<width*.84?2:1;',`const q=rim.rollCos<0?width-r:r;
         const level=q<width*.22?3:q<width*.59?4:q<width*.84?2:1;`);
 patch(' return {...result,rgba,raised}',` if(wide&&raised){
   const a=nativeGrid,mask=new Uint8Array(a.W*a.H);
   for(let j=0;j<a.H;j++){
     const start=O-a.O+(j+B-a.B)*W;
     mask.set(raised.subarray(start,start+a.W),j*a.W);
   }
   return {...result,rgba,raised:mask};
 }
 return {...result,rgba,raised}`);
 patch(`let tile;
function draw(g,x,y,opts={},unit=3.4,hint=false){
 if(!tile){tile=document.createElement('canvas');tile.width=W;tile.height=H}
 let a=raster(opts);tile.getContext('2d').putImageData(new ImageData(a.rgba,W,H),0,0);`,`const tiles=new Map();
function draw(g,x,y,opts={},unit=3.4,hint=false){
 const a=opts.prepared??raster(opts),{W,H,O,B}=a.grid;
 let tile=tiles.get(W);
 if(!tile){tile=document.createElement('canvas');tile.width=W;tile.height=H;tiles.set(W,tile)}
 tile.getContext('2d').putImageData(new ImageData(a.rgba,W,H),0,0);`);
};
