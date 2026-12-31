// Installed only for ?etherDebug=1. Reuses the live game's clocks, poses,
// hit geometry and camera. No debug flags are saved to the user's profile.
const EtherDebug=(()=>{
 const titles={approach:'接近',observe:'观察',flank:'找空侧',enter:'进场',attack:'起手',
   recover:'收招',retreat:'后撤',hit:'受击',guard:'格挡',death:'死亡'};
 const styles={anchor:'稳进',press:'压迫',bait:'诱攻'};
 const intents={watch:'观察',angle:'调角度',cover:'接应',flank:'绕侧',approach:'接近',enter:'进场',
   punish:'抓收招',defend:'自卫',counter:'反击',bait:'诱退',yield:'让位',avoid:'避让',regroup:'重整'};
 function install(hooks){
   const {depth,moves}=EtherMoves;
   const panel=document.createElement('div');
   panel.id='etherLab';
   panel.style.cssText='display:flex;gap:5px;flex-wrap:wrap;justify-content:center;padding:7px;border-radius:9px;background:#181b22ec;z-index:10';
   const select=(name,items)=>{
     const el=document.createElement('select');el.setAttribute('aria-label',name);
     for(const [id,label] of items)el.add(new Option(label,id));
     el.style.cssText='font:13px system-ui;color:white;background:#333843;border:0;padding:4px;border-radius:5px';
     panel.append(el);return el
   };
   const move=select('固定招式',[...Object.entries(moves).map(([id,s])=>[id,s.name]),['spike','重砸 · 地刺'],['wave','重砸 · 冲击波'],['leapWave','跳砸 · 环形冲击波'],['jade','普通以骸变体-1 · 定向爆破']]);
   const facing=select('出手方向',angles.map((s,i)=>[i,s]));
   const button=(name,fn)=>{
     const b=document.createElement('button');b.textContent=name;
     b.style.cssText='font:13px system-ui;background:#f5f6f8;color:#12141a;padding:4px 9px;border:0;border-radius:5px;min-height:28px';
     b.onclick=()=>{fn();game.focus({preventScroll:true})};panel.append(b);return b
   };
   const fire=()=>{
     const id=move.value,extra=id==='wave'||id==='spike';
     if(id==='leapWave')hooks.force('leap',+facing.value,275,'wave');
     else hooks.force(extra?'hammer':id,+facing.value,extra?184:undefined,extra?id:'plain');
     update(0)
   };
   function step(){
     paused=false;update(1/60);paused=true;refresh()
   }
   button('出招',fire);const slow=button('慢放',()=>{speed=speed===.25?1:.25;slow.textContent=speed===.25?'原速':'慢放';refresh()});
   button('逐帧',step);button('恢复 AI',()=>restart(false));
   button('判定',()=>{lab.visible=!lab.visible;details.disabled=!lab.visible});
   const details=button('隐藏受击详情',()=>{
     lab.details=!lab.details;details.textContent=lab.details?'隐藏受击详情':'受击详情'
   });
   panel.title='青色为预备位置，红色为当前判定。按 P 暂停，句号逐帧，回车重新出招。';
   addEventListener('keydown',e=>{
     if(mode||window.pixelPainting||e.altKey||e.ctrlKey||e.metaKey||panel.contains(e.target))return;
     if(e.code==='Period'||e.code==='Enter'&&e.target===game){
       e.preventDefault();e.stopImmediatePropagation();if(e.code==='Period')step();else fire()
     }
   },true);
   // Keep the changing values off the actors. The most recent contact
   // uses its saved resistance, even after it cancels the target's move.
   const report=document.createElement('div'),cards=[];
   report.id='etherResolve';report.hidden=true;
   // Small canvases have no safe corner. Put debug controls outside the
   // stage, beneath it on phones and next to it on short wide screens.
   const small=matchMedia('(max-width:820px), (max-height:590px)');
   const dock=document.createElement('aside'),style=document.createElement('style');
   dock.id='etherDock';$('theatre').append(dock);
   style.textContent=`
     #stage #etherLab{position:absolute;bottom:2%;left:50%;transform:translateX(-50%);width:max-content;max-width:95%}
     #etherResolve{color:#f6f8ff;text-align:left;font:500 clamp(11px,1vw,13px)/1.4 system-ui;font-variant-numeric:tabular-nums;white-space:pre-line}
     #etherResolve>div{border-radius:5px;padding:5px 8px;background:#11131bdb;border-left:3px solid}
     #statusStrip #etherResolve{position:absolute;left:0;top:calc(100% + 5px);width:max-content;max-width:100%;pointer-events:none}
     #statusStrip #etherResolve>div+div{margin-top:4px}
     #etherDock{display:flex;flex-direction:column;gap:5px}
     #etherDock #etherLab{flex:none}
     #etherDock #etherLab button{height:28px}
     #etherDock #etherResolve{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:4px;overflow:auto}
     @media(orientation:landscape) and (min-width:560px){
       #theatre:has(>#etherDock:not([hidden])){position:relative;padding-right:240px;width:min(100% - 2 * var(--space),var(--stage-limit) + 240px)}
       #etherDock{position:absolute;width:232px;right:0;top:50%;transform:translateY(-50%);max-height:calc(100dvh - var(--bar) - 6px)}
       #etherDock #etherResolve{font-size:11px;line-height:1.22;scrollbar-width:thin}
       #etherDock #etherResolve>div{padding-block:3px}
     }`;
   document.head.append(style);
   function layout(){
     dock.hidden=!small.matches||!!mode||!!window.pixelPainting;
     panel.hidden=!!mode||!!window.pixelPainting;
     if(small.matches)dock.append(panel,report);
     else{stage.append(panel);$('statusStrip').append(report)}
   }
   new MutationObserver(layout).observe(stage,{attributes:true,attributeFilter:['data-mode']});
   small.addEventListener('change',layout);layout();
   const num=n=>Number.isFinite(n)?Math.round(n*10)/10:'∞';
   const ms=t=>Math.round(t*1000)+'ms';
   function describe(i,name,v,r){
     const {value,armor,phase}=Duel.resistance(v),{last}=r;
     const badge=r.broken?' '+ms(r.broken):r.guard?' '+ms(r.guard):armor?' · 霸体':'';
     const lines=[name+' · '+phase+badge+'　抗打断 '+num(value),
       '韧性 '+num(r.poise)+'/'+r.max+'　硬直 '+ms(r.stun)+'　停顿 '+ms(r.stop)];
     if(last){
       lines.push('上次 '+last.move+' → '+last.phase+' · '+last.reason,
         '冲击 '+num(last.impact)+' 对 抗打断 '+num(last.resist)+'　削韧 '+num(last.loss),
         '伤害 '+num(last.damage)+(last.crit?' 暴击':'')+'　硬直 '+ms(last.stun)+'　停顿 '+ms(last.stop))
     }
     if(!cards[i])report.append(cards[i]=document.createElement('div'));
     const card=cards[i],label=lines.join('\n');
     if(card.textContent!==label){
       card.textContent=label;card.style.borderLeftColor=r.broken?'#ffe457':i?'#ffad52':'#77dfef'
     }
   }
   function draw(g){
     const visible=lab.visible&&Duel.active();
     report.hidden=!visible||!lab.details;
     if(!visible)return;
     const {units,lead,playerResolve}=Duel.result,k=cam[2]/viewScale;
     if(lab.details){
       describe(0,'玩家',hero,playerResolve);
       units.forEach((v,i)=>describe(i+1,v.jade?'普通以骸变体-1 '+v.jade.charge+'/'+v.jade.limit:v.kind?EtherMoves.moves[v.kind].name:v.form==='heavy'?'重型以骸':'普通以骸 '+(v.slot+1),v,v.resolve));
       while(cards.length>units.length+1)cards.pop().remove()
     }
     const main=units.find(v=>v.state==='attack')?.slot??lead;
     const line=(x,y,u,v)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()};
     const disc=(x,y,r)=>{g.beginPath();g.ellipse(x,y,r,r*depth,0,0,TAU);g.stroke()};
     const red='#ff654c',cyan='#62f5fe';
     g.save();g.lineWidth=2/k;
     for(const v of units){
       if(!v.hp)continue;
       const s=v.spec,t=v.time,hot=s&&t>=s.start&&t<=s.end;
       const q=v.target,aim=s?v.angle:v.aim;
       g.strokeStyle=hot?red:cyan;
       if(q){
         g.setLineDash([4,5]);line(v.x,v.y,q.x,q.y);g.setLineDash([]);
         line(q.x-6,q.y,q.x+6,q.y);line(q.x,q.y-6,q.x,q.y+6)
       }
       g.save();g.translate(v.x,v.y);g.scale(1,depth);
       line(0,0,Math.cos(aim)*46,Math.sin(aim)*46);
       if((s?.id==='gravity'||s?.id==='ram')&&t<=s.end){
         g.beginPath();g.arc(0,0,s.radius,0,TAU);g.stroke();
         if(s.id==='gravity'&&t<s.pullEnd){
           g.setLineDash([5,5]);g.beginPath();g.arc(0,0,s.pull,0,TAU);g.stroke()
         }
       }else if(s&&!s.ground&&t<=s.end){
         if(!hot)g.setLineDash([4,4]);
         const h=EtherMoves.shape(v,t);
         if(s.arc){
           g.beginPath();g.moveTo(0,0);g.arc(0,0,180,aim-s.arc,aim+s.arc);g.closePath();g.clip()
         }
         g.rotate(h.a);g.beginPath();
         g.roundRect(h.inner-h.radius,-h.radius,h.outer-h.inner+2*h.radius,h.radius*2,h.radius);
         g.fillStyle=hot?'#ff392662':'#33d3ff30';g.fill();g.stroke()
       }
       g.restore();
       if(s?.ground&&t<s.start){
         const p=Duel.forecast(v);g.setLineDash([4,4]);
         disc(p.x,p.y,s.jump?s.radius:HammerField.radiusOf(v.form==='heavy'));
         if(v.variant==='spike')for(const b of HammerField.spikes){
           const q=EtherMoves.point(p,aim,b.distance);disc(q.x,q.y,b.radius)
         }
         g.setLineDash([])
       }
       const primary=main===v.slot;
       const variant=v.variant==='spike'?'·地刺':v.variant==='wave'?'·冲击波':'';
       const intent=v.jade?.recover?'击破 '+ms(v.jade.recover):
         v.state==='guard'?titles.guard+' '+ms(v.resolve.guard):
         v.state==='hit'?titles.hit:intents[v.purpose]||titles[v.state];
       const tag=(primary?'主攻 ':'')+(v.slot+1)+' '+styles[v.style]+'  '+(s?s.name+variant+' '+t.toFixed(2)+'s  '+(hot?'有效':titles[v.state])+(v.locked?' · 锁向':' · 瞄准'):intent);
       g.save();g.translate(v.x,v.y+30);g.scale(1/k,1/k);
       g.font='600 16px system-ui';g.textAlign='center';
       const w=g.measureText(tag).width+18;g.fillStyle='#11131bea';g.fillRect(-w/2,0,w,29);
       g.fillStyle=primary?'#e1ff72':'#f7fbff';g.fillText(tag,0,20);g.restore()
     }
     g.strokeStyle=red;
     for(const s of Duel.pulses)if(s.age<=EtherPulse.duration){
       const r=EtherPulse.radius(s.age),inner=Math.max(0,r-EtherPulse.width);
       const a=s.angle,b=EtherPulse.spec.arc;
       g.save();g.translate(s.x,s.y);g.scale(1,EtherMoves.depth);
       g.beginPath();g.arc(0,0,r,a-b,a+b);g.arc(0,0,inner,a+b,a-b,true);
       g.closePath();g.fillStyle='#48ffd74a';g.fill();g.stroke();g.restore()
     }
     for(const s of Duel.impacts){
       if(s.age<1/30)disc(s.x,s.y,s.radius);
       if(s.hit)continue;
       for(const p of s.line)if(s.age>=p.start&&s.age<=p.start+p.active)disc(p.x,p.y,p.radius);
       const ring=HammerField.ring;
       if(s.variant==='wave'&&s.age>=ring.delay&&s.age<=ring.delay+ring.duration){
         for(const r of [HammerField.radius(s.age)-ring.width,HammerField.radius(s.age)+ring.width]){
           g.beginPath();let pen=false;
           for(let i=0;i<=128;i++){
             const x=r*Math.cos(i*TAU/128),y=r*Math.sin(i*TAU/128);
             if(HammerField.ray(s,x,y).open<.18){pen=false;continue}
             if(pen)g.lineTo(s.x+x,s.y+s.waveDepth*y);else g.moveTo(s.x+x,s.y+s.waveDepth*y);
             pen=true
           }
           g.stroke()
         }
       }
     }
     g.restore()
   }
   const lab={...hooks,visible:true,details:true,isolated:false,draw};
   return lab
 }
 return {install}
})();
