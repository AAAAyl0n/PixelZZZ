 // 0° points right. A positive angle turns clockwise in screen space.
 // Keep the rotation accumulated during a drag separate from its display.
 let dialDrag=null;
 const dialTicks=Array.from({length:24},(_,i)=>
   '<path d="M '+(i%6?32:30)+' 0 H 34" transform="rotate('+i*15+')" stroke="'+
   (i%6?'#d8dde7':'#8793a9')+'" stroke-width="'+(i%6?'1':'1.6')+'"/>').join('');
 function changeAngle(i,value,drag){
   if(!enabled()||poseNow.drawn===false)return;
   const next=editValue(i,value*sign(i));
   if(next===num(offsets()[i]))return;
   if(!drag?.changed)remember();
   if(drag)drag.changed=true;
   keyAt().v[i]=next;dirty=true;mark=i;render();
 }
 function dialKey(e){
   const dial=root.activeElement;
   if(!dial?.classList.contains('mDial')||e.ctrlKey||e.metaKey||e.altKey)return false;
   const i=+dial.dataset.channel;
   const step={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,Home:0}[e.code];
   if(step==null)return false;
   e.preventDefault();
   if(!dialDrag&&dial.getAttribute('aria-disabled')!=='true'){
     changeAngle(i,step?live()[i]+step*(e.shiftKey?15:1):0);
   }
   return true;
 }
 function createBladeDial(i,title){
   const dial=document.createElement('div');
   dial.id='mDial'+i;dial.className='mDial';dial.dataset.channel=i;
   dial.setAttribute('role','slider');dial.setAttribute('aria-label',title+'旋钮');
   dial.setAttribute('aria-valuemin',low(i));dial.setAttribute('aria-valuemax',range(i));
   dial.innerHTML='<svg viewBox="-36 -36 72 72" aria-hidden="true">'+dialTicks+
     '<circle r="26" stroke="#dce2eb" fill="#fafbfc" stroke-width="2"/>'+
     '<circle class="arc" r="26" stroke="currentColor" stroke-width="2.5" fill="none" pathLength="360"/>'+
     '<g class="needle"><path d="M0 0H26" stroke="currentColor" stroke-width="2"/>'+
     '<circle r="2.8" fill="currentColor"/><circle cx="26" r="4.5" fill="#fff" stroke="currentColor" stroke-width="2.4"/></g></svg>';
   const arc=dial.querySelector('.arc'),needle=dial.querySelector('.needle');
   function position(e){
     const box=dial.getBoundingClientRect();
     const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
     if(Math.hypot(x,y)<box.width*.1)return null;
     return Math.atan2(y,x)*180/Math.PI;
   }
   function steer(e){
     const drag=dialDrag;
     if(!drag||drag.dial!==dial||drag.id!==e.pointerId)return;
     const angle=position(e);if(angle==null)return;
     // The roll keeps whole turns. Constrain its accumulator at the end
     // stops so reversing direction takes immediate effect.
     const next=drag.total+studio.headingDelta(drag.angle,angle);
     drag.total=rot(i)?next:limit(next,low(i),range(i));
     drag.angle=angle;
     const step=e.shiftKey?15:1;
     changeAngle(i,Math.round(drag.total/step)*step,drag);
   }
   dial.onpointerdown=e=>{
     if(e.button!==0||dialDrag||dial.getAttribute('aria-disabled')==='true')return;
     e.preventDefault();dial.focus({preventScroll:true});mark=i;
     const value=live()[i],angle=position(e);
     dialDrag={dial,id:e.pointerId,total:value,angle:value,changed:false};
     dial.setPointerCapture(e.pointerId);
     // Picking up the handle shouldn't jump to the edge of the pointer.
     if(angle!=null&&Math.abs(studio.headingDelta(value,angle))<10&&!e.shiftKey)dialDrag.angle=angle;
     else steer(e);
   };
   dial.onpointermove=steer;
   dial.onpointerup=dial.onpointercancel=dial.onlostpointercapture=e=>{
     if(dialDrag?.dial===dial&&dialDrag.id===e.pointerId)dialDrag=null;
   };
   return {dial,update(value,disabled){
     dial.tabIndex=disabled?-1:0;
     dial.setAttribute('aria-disabled',String(disabled));
     dial.setAttribute('aria-valuenow',value);dial.setAttribute('aria-valuetext',value+'°');
     const sweep=Math.abs(value)%360||(value?360:0);
     arc.setAttribute('stroke-dasharray',sweep+' 360');
     arc.setAttribute('transform',value<0?'scale(1 -1)':'scale(1 1)');
     needle.setAttribute('transform','rotate('+value+')');
   }};
 }
