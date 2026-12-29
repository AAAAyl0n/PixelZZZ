// The arena is a 16:10 view of the existing meadow. The action grid and
// side-by-side reference frames keep their own fixed coordinate system.
module.exports=function battleFrame(html){
 const replace=(key,value)=>{
   if(html.split(key).length!==2)throw Error('Arena viewport hook: '+key);
   html=html.replace(key,()=>value);
 };
 const width=1264,height=790;
 replace('<canvas id="game" width="1260" height="530"',`<canvas id="game" width="${width}" height="${height}"`);
 replace('#stage[data-mode="0"] #game{cursor:crosshair}', '#stage[data-mode="0"] #game{cursor:crosshair;aspect-ratio:16/10}');
 replace('function refresh(){\n $(\'stage\').dataset.mode=mode;',`function refresh(){
 $('stage').dataset.mode=mode;
 // Changing the backing dimensions clears the context. Do it only on
 // entering or leaving the arena, never on a pause or a tool change.
 const viewportWidth=mode?1260:${width};
 if(game.width!==viewportWidth){
   game.width=viewportWidth;game.height=mode?530:${height};
 }`);
 replace('const box=framingBox(),height=Math.min(530,box.bottom-box.top);\n   return mix(base,Math.min(base,530/height),ease(framing))',
   'const box=framingBox(),height=Math.min(game.height,box.bottom-box.top);\n   return mix(base,Math.min(base,game.height/height),ease(framing))');
 // Keep collisions and hit tests in continuous world coordinates. No
 // zoom-dependent clamps on movement, dashes, lunges or knockback.
 replace(' a.x=cap(a.x,44,1216);a.y=cap(a.y,125,494)\n','');
 replace('x:cap(x,50,1210),y:cap(y,heavy()?166:132,489),wait','x,y,wait');
 replace('const side=hero.x<918?1:-1;', 'const side=vx(hero.d)<-.1?-1:1;');
 replace('const y=cap(hero.y,197,416);','const y=hero.y;');
 replace('v.x=cap(v.x+x,48,1212);v.y=cap(v.y+.78*y,heavy()?166:132,494)','v.x+=x;v.y+=.78*y');
 // Frame the two fighters together during close combat. As the target
 // leaves the view the player smoothly becomes the sole camera anchor.
 replace('let zoomK=Duel.zoom([1,1.65,2.6][zoom]),W=1260/zoomK,H=530/zoomK;',`const zoomK=Duel.zoom([1,1.65,2.6][zoom]),W=game.width/zoomK,H=game.height/zoomK;
 const dx=foe[0]-p.x,dy=foe[1]-p.y;
 const near=1-ease((Math.max(Math.abs(dx)/W,Math.abs(dy)/H)-.4)/.6);`);
 replace('cap(p.x+(foe[0]-p.x)*.35,W/2,1260-W/2),cy=cap(p.y-', 'p.x+dx*.35*near,cy=p.y-');
 replace(',H/2,530-H/2);',';');
 // The grass atlas repeats every N cells. Its rows are indexed by &M.
 // Measure X to the nearest copy as well, including west of the origin.
 // Wrap grass samples only, never enemy, player or projectile positions.
 replace('function slash(x,y,d,weapon,shape,t,hand=1,turn=false){',`const grassDx=d=>d-N*round(d/N);
function slash(x,y,d,weapon,shape,t,hand=1,turn=false){`);
 replace('const X=2*bx[k]-x;', 'const X=2*grassDx(bx[k]-.5*x);');
 replace('const dx=(2*bx[k]-s.x)/width;', 'const dx=2*grassDx(bx[k]-.5*s.x)/width;');
 replace('const x=bx[k]*2-s.x;', 'const x=2*grassDx(bx[k]-.5*s.x);');
 replace('const rx=bx[k]-X,ry=yy-Y-.7;', 'const rx=grassDx(bx[k]-X),ry=yy-Y-.7;');
 // Prevent distant actors from imprinting ghost footprints a tile away.
 replace('const [cx,cy,dash]=people[j],X=cx*.5,Y=cy*.5;',`const [cx,cy,dash]=people[j],X=cx*.5,Y=cy*.5;
   if(X<viewX-48||X>viewX+surface.width+48||Y<viewY-48||Y>viewY+surface.height+48){
     feet[j]=null;
     continue;
   }`);
 // Allow for the toolbar height in short windows, even on wide monitors.
 replace('</head>',`<style>
 @media(pointer:coarse){
   #stage[data-mode="0"]{--attack-width:clamp(38px,11%,98px)}
   #stage[data-mode="0"] #pad,#stage[data-mode="0"] #rush{padding:0;height:auto;line-height:1}
   #stage[data-mode="0"] #pad{width:var(--attack-width)}
   #stage[data-mode="0"] #rush{width:clamp(36px,9%,80px);right:calc(6% + var(--attack-width))}
 }
 @media(min-width:731px){
   main:has(#stage[data-mode="0"]){
     --view-width:calc((100dvh - 222px)*1.6);
     width:min(1490px,94vw,max(718px,var(--view-width)));
     container:battle / inline-size
   }
   #stage[data-mode="0"]{width:min(100%,var(--view-width));margin-inline:auto}
 }
 @media(min-width:731px) and (max-height:810px){
   main:has(#stage[data-mode="0"]){--view-width:calc((100dvh - 176px)*1.6)}
 }
 @media(min-width:731px) and (max-height:680px){
   main:has(#stage[data-mode="0"]){--view-width:calc((100dvh - 156px)*1.6)}
 }
 @container battle (max-width:1130px){
   #weapons kbd,#identity kbd{display:none}
   #tools button,#weapons button{padding-inline:9px;gap:5px;font-size:12px}
   #tools #etherealTools button{padding-inline:8px}
   #views button{padding-inline:12px}
   #weapons canvas{width:25px;height:25px}
   #hints{gap:9px}
 }
 @container battle (max-width:963px){
   #identity span,#tools svg,#tools .simulation::before{display:none}
   #tools,#weapons{gap:4px}
   #tools button,#weapons button,#tools #etherealTools button{padding-inline:7px}
   #hints{gap:7px}
   footer{font-size:11px}
   h1{font-size:18px}
 }
 @container battle (max-width:730px){
   #tools button,#weapons button,#tools #etherealTools button{padding-inline:5px}
   #weapons canvas{width:21px;height:21px}
 }
 @media(max-width:375px){
   main:has(#stage[data-mode="0"]){margin-block:4px}
   main:has(#stage[data-mode="0"]) h1{font-size:16px;white-space:nowrap}
   main:has(#stage[data-mode="0"]) #identity span{display:none}
 }
 @media(max-height:490px) and (orientation:landscape){
   body:has(#stage[data-mode="0"]){display:flow-root}
   main:has(#stage[data-mode="0"]){width:96vw;--view-width:max(248px,calc((100dvh - 104px)*1.6))}
   main:has(#stage[data-mode="0"]) #identity span{display:none}
   main:has(#stage[data-mode="0"]) .row{gap:5px}
   main:has(#stage[data-mode="0"]) #tools button,
   main:has(#stage[data-mode="0"]) #weapons button{gap:3px;padding-inline:5px;font-size:11px}
   #stage[data-mode="0"]{width:min(100%,var(--view-width));margin-inline:auto}
 }
 @media(max-height:490px) and (orientation:landscape) and (max-width:605px){
   main:has(#stage[data-mode="0"]) #weapons canvas{display:none}
   main:has(#stage[data-mode="0"]) #weapons button{padding-inline:3px}
   main:has(#stage[data-mode="0"]) #tools:has(#etherealDuel){width:auto;gap:2px}
   main:has(#stage[data-mode="0"]) #tools #etherealTools{flex-basis:auto}
 }
 </style></head>`);
 return html;
};
