'use strict';
// node work/hd/arena/pixel-scale-test.cjs [dist/index.html]
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');

async function checkEyes(){
 // Let ResizeObserver see the new layout before drawing the paused frame.
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 Object.assign(hero,{d:2,head:2,aim:2,bearing:2,travel:2});
 cursor=null;clock=1;paused=true;
 const sizes=[];
 for(zoom=0;zoom<3;zoom++){
   for(const x of [605,629,632]){
     hero.x=x;foe[0]=930;update(0);
     const b=game.getBoundingClientRect(),px=n=>Math.round(n*devicePixelRatio);
     if(game.width!==px(b.right)-px(b.left)||game.height!==px(b.bottom)-px(b.top))
       throw Error('Battle canvas is being resampled');
     const [l,t,k]=cam,n=Math.round(3.4*k);
     if(!n||Math.abs(3.4*k-n)>1e-6)throw Error('Fractional sprite scale '+k);
     // Compare the actual two rows of both eyes against the native sprite.
     // Every single source cell must cover exactly n by n canvas pixels.
     const sprite=Hero.raster({...mainFrame,t:clock,arena:true});
     const {W,O,B}=sprite.grid,source=new Uint32Array(sprite.rgba.buffer);
     const head=sprite.layers.find(layer=>layer.id==='m_front');
     const u=Math.round(head.at[0])-3,v=Math.round(head.at[1])-3;
     const left=Math.round((hero.x-l)*k)+u*n,top=Math.round((hero.y-t)*k)+v*n;
     const actual=new Uint32Array(g.getImageData(left,top,7*n,2*n).data.buffer);
     for(let j=0;j<2*n;j++)for(let i=0;i<7*n;i++){
       const expected=source[(B+v+Math.floor(j/n))*W+O+u+Math.floor(i/n)];
       if(actual[j*7*n+i]!==expected)throw Error('Uneven eye pixels '+[game.width,zoom,x,n,i,j])
     }
     if(x===605)sizes.push(n)
   }
 }
 return sizes
}

(async()=>{
 const file=path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html'));
 const browser=await chromium.launch({channel:'chrome'});
 try{
   for(const deviceScaleFactor of [1,1.25,2]){
     const page=await browser.newPage({offline:true,deviceScaleFactor,viewport:{width:1436,height:920}});
     await page.goto(pathToFileURL(file).href+'?hero=manato&scene=meadow');
     await page.evaluate(async()=>{
       await arenaReady;cancelAnimationFrame(loopId);Wardrobe.select('manato');Duel.off();restart(false)
     });
     const wide=await page.evaluate(checkEyes);
     await page.setViewportSize({width:844,height:390});
     const narrow=await page.evaluate(checkEyes);
     await page.evaluate(()=>{
       setMode(1);update(0);
       if(game.width!==1260||game.height!==530)throw Error('Unexpected motion grid dimensions');
       setMode(0);update(0)
     });
     await page.evaluate(checkEyes);
     console.log({deviceScaleFactor,wide,narrow});
     await page.close()
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
