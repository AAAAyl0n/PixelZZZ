// The arena uses a 16:10 view. The action grid and
// side-by-side reference frames keep their own fixed coordinate system.
module.exports=function battleFrame(html){
 const replace=(key,value)=>{
   if(html.split(key).length!==2)throw Error('Arena viewport hook: '+key);
   html=html.replace(key,()=>value);
 };
 const width=1264,height=790;
 replace('<canvas id="game" width="1260" height="530"',`<canvas id="game" width="${width}" height="${height}"`);
 replace('#stage[data-mode="0"] #game{cursor:crosshair}', '#stage[data-mode="0"] #game{cursor:crosshair;aspect-ratio:16/10}');
 // Frame the two fighters together during close combat. As the target
 // leaves the view the player smoothly becomes the sole camera anchor.
 replace('let zoomK=Duel.zoom([1,1.65,2.6][zoom]),W=1260/zoomK,H=530/zoomK;',`const zoomK=Duel.zoom([1,1.65,2.6][zoom]),W=game.width/zoomK,H=game.height/zoomK;
 const focus=lockedEnemy();
 const dx=(focus?.x??foe[0])-p.x,dy=(focus?.y??foe[1])-p.y;
 const near=1-ease((Math.max(Math.abs(dx)/W,Math.abs(dy)/H)-.4)/.6);`);
 replace('cap(p.x+(foe[0]-p.x)*.35,W/2,1260-W/2),cy=cap(p.y-', 'p.x+lockPan.offset(dx*.35*near),cy=p.y-lockPan.height');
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
 return html;
};
