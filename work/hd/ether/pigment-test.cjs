'use strict';
// node work/hd/ether/pigment-test.cjs [dist/index.html]
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({offline:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=b&etherDebug=1');
 const res=await p.evaluate(async()=>{
  await arenaReady;cancelAnimationFrame(loopId);Duel.debug.visible=false;restart(false);
  const report={variants:0,hero:0,checks:0,attack:0,plates:0,originalCells:0,rimCells:0,heroSeams:0,etherSeams:0};
  const check=(v,m)=>{if(!v)throw Error(m);report.checks++};
  const rgb=(a,k)=>a[k]<<16|a[k+1]<<8|a[k+2];
  const inks=new Set([0,0x151624,0x18141e,0x191721,0x181622,0x171521,0x191725,0x171622]);
  const shell=new Set([0x13141b,0x191b1e,0x111020]);
  // The editor encodes pure black separately from transparency. Test
  // both this internal seam and the untouched core of a solid black panel.
  const tile=new Uint32Array(81).fill(0x1000000);
  tile[39]=0xbec2cf;
  const ink=Pigment.brush(tile,9,4,9,1);
  check(ink(40,tile[40])!==tile[40]&&ink(41,tile[41])===tile[41],'custom black');
  function alpha(raw,next,msg){
    for(let i=3;i<raw.length;i+=4)if(raw[i]!==next[i])throw Error(msg+' alpha');
  }
  for(const body of ['silver','manato','billy','pixel']){
    Wardrobe.select(body==='pixel'?'billy':body);billyLook.reference=body!=='pixel';Hero.invalidatePose();restart(false);
    const src=JSON.stringify(Parts);
    for(let d=0;d<8;d++)for(const act of ['idle','run','guard']){
      const opts={d,act:act==='guard'?'idle':act,u:.3,weapon,t:.4,sun:0,
        guard:act==='guard'?{weight:1,pulse:.25}:null};
      const old=Hero.raster(opts),brush=Pigment.brush;
      let pix,frame;
      Pigment.brush=(cells,...args)=>{pix=cells;return brush(cells,...args)};
      try{frame=Hero.raster({...opts,arena:true,sun:.93,illumination:()=>1})}
      finally{Pigment.brush=brush}
      const shadow=Hero.raster({...opts,arena:true,sun:.14,illumination:()=>0});
      alpha(old.rgba,frame.rgba,body+d);alpha(old.rgba,shadow.rgba,body+d);
      check(JSON.stringify(frame.bones)===JSON.stringify(old.bones),'bones '+body);
      check(frame.rgba.some((v,i)=>v!==shadow.rgba[i]),'no shade '+body);
      // Compare the actual depth winners with unlit, authored RGB, not
      // with another lit frame. Only linework may change.
      const w=frame.grid.W;
      let fixed=0,rim=0;
      for(let i=0;i<pix.length;i++){
        if(!pix[i])continue;
        const k=4*i;
        const ref=rgb(old.rgba,k);
        if(inks.has(ref)){
          if(rgb(frame.rgba,k)!==rgb(shadow.rgba,k)){
            if(!pix[i-w]||!pix[i+w]||!pix[i+1]||!pix[i-1])rim++;
            else report.heroSeams++
          }
          continue
        }
        if(rgb(frame.rgba,k)!==ref||rgb(shadow.rgba,k)!==ref)throw Error('body tint '+[body,act,d,i]);
        fixed++
      }
      check(fixed>40&&rim>0,'missing body or unlit rim '+[body,act,d,fixed,rim]);
      report.originalCells+=fixed;report.rimCells+=rim;
      check(Hero.raster(opts).rgba.every((v,i)=>v===old.rgba[i]),'contamination '+body);
      report.hero++;
    }
    check(JSON.stringify(Parts)===src,'parts '+body);
  }
  const make=()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=354;return canvas.getContext('2d',{willReadFrequently:true})};
  const live=make(),cache=make();
  for(const id of ['normal','heavy','jade','gravity','ram']){
   const heavy=id==='heavy';
   Rival.setForm(heavy?'heavy':'normal');
   const reaction=id==='jade'?{jade:EtherPulse.init()}:['ram','gravity'].includes(id)?{species:id}:null;
   for(let d=0;d<8;d++)for(const sun of [.13,.94]){
    const args=[d,'idle',.21,sun,0,'plain',null,reaction];
    const before=Rival.raster(...args.with(3,0)),surface={arena:true},after=surface.rgba=Rival.raster(...args,surface);
    alpha(before,after,id+d);
    for(let k=0;k<after.length;k+=4){
      if(!after[k+3]||rgb(before,k)===rgb(after,k))continue;
      const outer=[4,-4,4*Rival.W,-4*Rival.W].some(offset=>!before[k+offset+3]);
      if(!shell.has(rgb(before,k)))throw Error('shell tint '+[id,d,k]);
      if(!outer)report.etherSeams++
    }
    live.clearRect(0,0,354,354);cache.clearRect(0,0,354,354);
    Rival.draw(live,177,240,...args,true);Rival.draw(cache,177,240,...args,true,surface);
    const a=live.getImageData(0,0,354,354).data,b=cache.getImageData(0,0,354,354).data;
    check(a.every((v,i)=>v===b[i]),'cache '+id+d);
    check(after.some((v,i)=>v!==before[i]),'unchanged '+id+d);
    report.variants++
   }
  }
  for(const s of Object.values(EtherMoves.moves)){
   const form=EtherMoves.profiles.heavy.moves.includes(s.id)?'heavy':'normal';Rival.setForm(form);
   for(let d=0;d<8;d++)for(let f=0;f<=9;f++){
     const time=s.start*(f+.85)/9,v={form,facing:d,spec:s,x:170,y:190,hp:10,angle:d*Math.PI/4,time,travel:EtherMoves.drive(s,time),resolve:EtherImpact.init(form)};
     const args=[d,'attack',EtherMoves.phase(s,time),.89,f===2?.56:0,s.id==='hammer'?'spike':'plain',EtherMoves.motion(v),EtherImpact.pose(v)];
     const old={},surface={arena:true},raw=Rival.raster(...args,old),graded=surface.rgba=Rival.raster(...args,surface);
     alpha(raw,graded,s.id+d+f);
     const expected=Rival.draw(live,170,195,...args,true,surface);
     check(expected===surface.visible,'depth '+s.id);
     if(surface.visible)for(let j=-6;j<6;j++){
       check(old.visible(2*j,-4*j,j)===expected(2*j,-4*j,j),'depth mismatch '+s.id)
     }
     report.attack++
   }
  }
  Rival.setForm('heavy');
  for(const channel of ['guard','heat']){
   const series=[];
   for(let n=0;n<=12;n++){
    const p={guard:0,heat:0,seam:0};p[channel]=n/12;
    const args=[1,'idle',.2,0,0,'plain',null],reference=Rival.raster(...args,null),sample=Rival.raster(...args,{plates:p},{arena:true});
    const color=new Set();
    for(let i=0;i<reference.length;i+=4)if(rgb(reference,i)===0x52525c)color.add(rgb(sample,i));
    series.push(color);report.plates++;
   }
   const peak=channel==='guard'?0x3285a7:0xe85926;
   check(series[12].has(peak),'peak '+channel);
   check(new Set(series.flatMap(x=>[...x])).size>9,'midtones '+channel)
  }
  check(report.heroSeams>0&&report.etherSeams>0,'internal ink missing');
  return report
 });
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?scene=meadow');
 res.exposure=await p.evaluate(async()=>{
   await arenaReady;cancelAnimationFrame(loopId);update(0);
   // Hold the pose and foot-point exposure fixed so only the spatial
   // light probe can account for a change in contour colour.
   const source=Turf.light;
   let grey,sun;
   try{
     Turf.light=x=>x<620?.08:.96;
     grey={probe:Pigment.probe(240,330)};
     sun={probe:Pigment.probe(840,330)};
     const border=Pigment.probe(600,330);
     if(border(0,100)-border(0,0)<.4)throw Error('flat probe')
   }finally{Turf.light=source}
   const samePose={...playerPose(hero),arena:true,sun:.6};
   const pair=(a,b,w)=>{
     let changed=0,seams=0;
     for(let k=0;k<a.length;k+=4){
       if(a[k+3]!==b[k+3])throw Error('light changed silhouette');
       if(!a[k+3])continue;
       if(![4,-4,w*4,-w*4].some(d=>!a[k+d+3])){
         if(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2])seams++;
         continue
       }
       if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>=6)changed++
     }
     if(changed<15||!seams)throw Error('missing rim response '+[changed,seams]);
     return {changed,seams}
   };
   const fighter=p=>Hero.raster({...samePose,illumination:p.probe});
   const monster=p=>Rival.raster(3,'idle',.22,.6,0,'plain',null,null,{arena:true,illumination:p.probe});
   const a=fighter(grey),b=fighter(sun);
   const out=[pair(a.rgba,b.rgba,a.grid.W),pair(monster(grey),monster(sun),Rival.W)];
   // Repeat on the level's actual shadow map with the same idle pose.
   let lit,dark;
   for(let y=140;y<1500&&(!lit||!dark);y+=30)for(let x=-1400;x<2600;x+=30){
     const level=Turf.light(x,y),head=Turf.light(x+55,y+30);
     if(level>.8&&head>.8&&!lit)lit={probe:Pigment.probe(x,y)};
     if(level<.2&&head<.2&&!dark)dark={probe:Pigment.probe(x,y)}
   }
   if(!lit||!dark)throw Error('no sun or shade');
   out.push(pair(fighter(lit).rgba,fighter(dark).rgba,a.grid.W));
   return out
 });
 if(errors.length)throw Error(errors);console.log(JSON.stringify(res));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
