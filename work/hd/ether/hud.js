// A high-density transparent overlay keeps the meters smooth while the
// battlefield uses nearest-neighbour sampling at every camera zoom.
const CombatHUD=(()=>{
 const face=new Image();
 face.src='data:image/png;base64,/*PORTRAIT*/';
 const ready=face.decode();
 const wrap=document.createElement('div');
 wrap.id='combatHud';wrap.hidden=true;
 wrap.innerHTML='<div id="statusStrip"><canvas width="1196" height="148" role="img"></canvas><button id="hudPause" type="button" aria-label="暂停"></button></div><canvas width="640" height="116" id="foeStatus" role="img" hidden></canvas>';
 $('stage').appendChild(wrap);
 const player=wrap.querySelector('canvas'),pause=$('hudPause'),enemy=$('foeStatus');
 pause.onclick=()=>{toggle();game.focus({preventScroll:true})};
 function draw(ctx,shape,color){
   ctx.fillStyle=color;ctx.fill(typeof shape==='string'?new Path2D(shape):shape)
 }
 function text(ctx,label,x,y,width,size,color='#fff'){
   ctx.save();ctx.translate(x,y);ctx.transform(.93,0,-.18,1,0,0);
   ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='900 '+size+'px "Arial Black",Arial,"Microsoft YaHei",sans-serif';
   ctx.fillText(label,0,1,width);ctx.restore()
 }
 function gradient(ctx,x,y,stops){
   const fill=ctx.createLinearGradient(x,0,y,0);
   for(const [p,color] of stops)fill.addColorStop(p,color);
   return fill
 }
 const health=new Path2D('M229 36 L239 13 Q241 8 248 8 H585 Q592 8 589 15 L588 18 Q587 21 582 21 H376 Q366 21 362 28 L355 38 Q353 42 346 42 H233 Q226 42 229 36Z');
 const stamina=new Path2D('M367 36 L370 31 Q372 27.5 378 27.5 H577 Q583 27.5 580 34 L579 37 Q577 41.5 571 41.5 H371 Q364 41.5 367 36Z');
 function bar(c,shape,x,width,t,paint){
   if(t<=0)return;
   c.save();c.clip(shape);c.fillStyle=paint;
   const r=x+(width+14)*t;
   c.beginPath();c.moveTo(0,0);c.lineTo(r,0);c.lineTo(r-22,50);c.lineTo(0,50);c.closePath();c.fill();
   c.restore()
 }
 // Like the health rails, each end is cut on the same diagonal. Fill from
 // the left so a full stagger bar is unambiguous even at small scales.
 function slim(c,x,y,width,t,color,track='#383943'){
   c.save();c.translate(x,y);c.transform(1,0,-.4,1,0,0);
   c.beginPath();c.roundRect(0,0,width,5.5,2);c.clip();
   c.fillStyle=track;c.fillRect(0,0,width,6);
   c.fillStyle=color;c.fillRect(0,0,width*cap(t),6);c.restore()
 }
 // The second fighter uses a separate, hand-drawn portrait.
 function brown(c){
   c.fillStyle='#655240';c.fillRect(62,0,175,74);
   draw(c,'M63 73 Q82 -36 153 -28 Q228 -20 235 68 L205 76 H66Z','#38242b');
   draw(c,'M75 77 Q83 13 98 -2 L211 -4 Q226 12 213 51 L190 76 H98Z','#865644');
   draw(c,'M99 -4 L188 -3 L192 29 Q187 56 150 72 Q114 68 101 36Z','#e6a077');
   draw(c,'M114 5 L181 12 Q193 24 181 47 Q171 60 152 67 Q116 58 113 32Z','#ffe2c0');
   for(const x of [126,169]){
     c.fillStyle='#fff6de';c.beginPath();c.ellipse(x,29,10,7,0,0,Math.PI*2);c.fill();
     c.fillStyle='#704224';c.beginPath();c.ellipse(x+3,29,5.8,7.6,0,0,Math.PI*2);c.fill();
     c.fillStyle='#2f1921';c.beginPath();c.ellipse(x+3,27,3.4,5,0,0,Math.PI*2);c.fill();
     c.fillStyle='white';c.beginPath();c.arc(x+1,26,1.8,0,Math.PI*2);c.fill();
     c.save();c.translate(x,0);draw(c,'M-14 19 Q-5 20 10 24 L12 28 Q0 22 -9 26Z','#45232a');c.restore()
   }
   draw(c,'M85 5 L100 -10 H203 Q212 22 192 46 L187 11 Q182 20 150 28 L158 13 Q144 22 136 22 L141 10 Q98 22 110 58 Q94 46 85 5Z','#65382d');
   draw(c,'M99 -2 H198 Q169 1 154 15 L158 9 L135 17 L144 6 Q116 12 99 30Z','#ae7350');
   draw(c,'M146 51 Q152 49 157 51 L152 53Z','#a45845');
 }
 let last='',foeLast='';
 function paint(a,state){
   const {life,maxLife,hurtAge}=state;
   const silver=isSilverHero(),hurt=cap(1-hurtAge/.32);
   const key=[silver,life,maxLife,paused,Math.round(8*a.stamina),Math.round(8*a.afterCost),a.tired>0,Math.round(hurt*20)].join('/');
   if(key===last)return;last=key;
   pause.title=paused?'继续':'暂停';pause.setAttribute('aria-label',pause.title);
   const c=player.getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,598,74);
   draw(c,'M2 57 L23 11 Q28 0 43 0 H586 Q602 0 596 16 L586 40 Q583 49 572 49 H347 Q341 49 337 55 L329 68 Q326 73 316 73 H14 Q-3 73 2 57Z','#050509');
   draw(c,'M10 58 L30 14 Q33 8 42 8 H72 Q80 8 77 16 L57 60 Q55 65 48 65 H15 Q7 65 10 58Z','#626269');
   draw(c,paused?'M32 55 L46 18 L58 36Z':'M21 56 L38 19 H47 L30 56Z M36 56 L53 19 H62 L45 56Z','#08080b');
   c.save();
   c.clip(new Path2D('M67 60 L89 13 Q91 8 98 8 H223 Q231 8 227 16 L207 60 Q205 65 199 65 H72 Q64 65 67 60Z'));
   c.fillStyle='#35323c';c.fillRect(63,6,168,62);
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   if(silver)c.drawImage(face,508,93,201,74,66,7,163,59);else brown(c);
   if(hurt>0){c.fillStyle='rgba(255,69,49,'+(.54*hurt)+')';c.fillRect(63,6,168,62)}
   c.restore();
   draw(c,health,'#202527');
   if(hurt>0)bar(c,health,225,366,(life+3*hurt)/maxLife,'#ff7759');
   bar(c,health,225,366,life/maxLife,gradient(c,228,589,[[0,'#00fb58'],[.17,'#0efa43'],[.56,'#99ff2d'],[1,'#e3ff1b']]));
   draw(c,stamina,a.tired>0?'#692c4b':'#2c2038');
   bar(c,stamina,365,217,cap(a.afterCost/pace.max),'#f7c8fc');
   bar(c,stamina,365,217,cap(a.stamina/pace.max),gradient(c,366,581,[[0,'#9934ff'],[.55,'#c348ff'],[1,'#dc67ff']]));
   text(c,life+' / '+maxLife,274,57.5,99,22);
   player.setAttribute('aria-label',(silver?'安比':'棕发剑士')+'，生命 '+life+' / '+maxLife+'，体力 '+Math.floor(a.stamina)+' / '+pace.max)
 }
 // Keep the same footprint for every weapon's threshold. Light the
 // newest facet on contact, then the whole row before the burst.
 function facets(c,count,limit,pulse,ready){
   const pitch=46/limit;
   c.save();c.translate(143,10);c.transform(1,0,-.34,1,0,0);
   for(let i=0;i<limit;i++){
     const filled=i<count;
     c.fillStyle=filled?'#20eab4':'#2b4848';
     c.beginPath();c.roundRect(0,0,pitch-3,16,1.5);c.fill();
     if(filled){
       c.fillStyle='#acffe9';c.fillRect(1,1,pitch-5,3);
       if(pulse&&(ready||i===count-1)){
         c.fillStyle='rgba(226,255,251,'+pulse/8+')';c.fill()
       }
     }
     c.translate(pitch,0)
   }
   c.restore()
 }
 function foeMeter({units}){
   // Assign names before removing defeated units so the second foe keeps its number.
   const rows=units.map((v,i)=>{
     const {hp,maxHp,state,time,spec,deadTime,resolve,jade,kind}=v;
     const broken=resolve.broken>0,ready=!!(resolve.guard&&EtherPulse.ready(v));
     return {label:v.form==='heavy'?'重型以骸':kind==='ram'?'普通以骸变体-2':kind==='gravity'?'普通以骸变体-3':jade?'普通以骸变体-1':'普通以骸 '+(i+1),hp,maxHp,kind,
       count:jade?.charge,limit:jade?.limit,ready,
       pulse:jade?Math.round(8*cap(jade.flash/.16)):0,
       warn:state==='attack'&&(v.form==='heavy'||time<spec.start),
       badge:broken?'失衡':resolve.stun&&resolve.last?.move==='撞击障碍'?'眩晕':v.reflected&&state==='attack'?'反弹':jade?.recover?'击破':ready?'临界':resolve.guard?'格挡':hp&&Duel.resistance(v).armor?'霸体':'',
       stagger:broken?1:cap(1-resolve.poise/resolve.max),
       opacity:hp>0?1:cap((.65-deadTime)/.22)}
   }).filter(row=>row.opacity>0);
   const key=rows.map(r=>[r.label,r.hp,r.maxHp,r.warn,r.opacity,r.badge,r.count,r.limit,r.pulse,Math.round(r.stagger*560)].join('/')).join('|');
   if(key===foeLast)return;foeLast=key;
   const height=66+72*Math.max(0,rows.length-1);
   if(enemy.height!==height*2)enemy.height=height*2;
   const c=enemy.getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,320,height);
   const rail=new Path2D('M15 45 L18 38 Q19 35 23 35 H296 Q299 35 298 38 L295 46 Q294 48 290 48 H17 Q13 48 15 45Z');
   const descriptions=[];
   rows.forEach(({label,hp,maxHp,warn,opacity,badge,stagger,count,limit,pulse,ready,kind},i)=>{
     const txt=Math.ceil(hp)+' / '+maxHp;
     const broken=badge==='失衡',jade=count!=null,wide=jade||!!kind;
     c.save();c.translate(0,i*72);c.globalAlpha=opacity;
     draw(c,'M18 6 Q20 0 27 0 H307 Q322 0 318 13 L302 57 Q300 64 290 64 H12 Q-4 64 2 48Z','#07070b');
     c.fillStyle='#f7f8fd';c.textAlign='left';c.textBaseline='middle';
     c.font='bold '+(wide?16:19)+'px "Microsoft YaHei",sans-serif';
     c.fillText(label,wide?23:28,18,wide?110:98);
     if(jade)facets(c,count,limit,pulse,ready);
     if(kind){
       c.fillStyle=kind==='ram'?'#ffbd68':'#d1b2ff';
       c.font='bold 16px "Microsoft YaHei",sans-serif';
       c.fillText(kind==='ram'?'冲撞':'引力',146,18)
     }
     if(badge){
       draw(c,wide?'M196 7 H238 L231 29 H189Z':'M134 7 H194 L187 29 H127Z',
         broken?'#ffe457':ready||badge==='击破'?'#91ffdd':badge==='格挡'?'#8ceff4':'#ffad52');
       c.fillStyle='#151521';c.font='bold 16px "Microsoft YaHei",sans-serif';
       c.fillText(badge,wide?198:144,18)
     }
     text(c,txt,wide?269:247,19,wide?62:93,21);
     draw(c,rail,'#30282c');
     bar(c,rail,14,291,hp/maxHp,gradient(c,15,297,[[0,'#ff3a55'],[1,warn?'#f4ff4f':'#ff9951']]));
     slim(c,14,52,279,stagger,broken?'#ffe457':'#ffad52');
     c.restore();
     descriptions.push(label+(badge?'，'+badge:'')+(jade?'，充能 '+count+' / '+limit:'')+'，生命 '+txt+'，失衡值 '+Math.round(100*stagger)+'%')
   });
   enemy.setAttribute('aria-label',descriptions.join('。'))
 }
 function show(visible,duel){
   if(wrap.hidden===visible)wrap.hidden=!visible;
   if(enemy.hidden===duel)enemy.hidden=!duel
 }
 return {ready,paint,foeMeter,show}
})();
function drawStamina(a){
 const count=Math.floor(a.stamina+1e-7);
 if(staminaText.value!==count)staminaText.value=count;
 CombatHUD.paint(a,Duel.result)
}
