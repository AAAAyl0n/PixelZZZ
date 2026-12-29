// Cubic Bézier timing in normalized time (x) and progress (y).
// Anchors stay at (0,0) and (1,1). Each handle is independently bounded.
function createMotionCurve(container, callbacks){
  container.classList.add('motionCurve');
  container.hidden=true;
  container.innerHTML=`
    <div class="curvePad">
      <div class="curvePlot" role="group" aria-label="插值曲线，横轴为时间，纵轴为动作进度">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path class="curveGrid" d="M0 0H100V100H0ZM25 0V100M50 0V100M75 0V100M0 25H100M0 50H100M0 75H100"/>
          <path class="curveReference" d="M0 100L100 0"/>
          <path class="curveArm" stroke="var(--curveA)"/>
          <path class="curveArm" stroke="var(--curveB)"/>
          <path class="curveStroke"/>
        </svg>
        <button type="button" class="curveHandle"></button>
        <button type="button" class="curveHandle"></button>
      </div>
    </div>
    <div class="curveReadout">
      <button type="button" tabindex="-1"></button>
      <button type="button" tabindex="-1"></button>
    </div>`;
  const plot=container.querySelector('.curvePlot');
  const handles=[...plot.querySelectorAll('.curveHandle')];
  const labels=[...container.querySelectorAll('.curveReadout button')];
  const arms=plot.querySelectorAll('.curveArm'),stroke=plot.querySelector('.curveStroke');
  let value=null,locked=false,drag=null;
  const bounded=n=>Math.max(0,Math.min(1,Math.round(n*1000)/1000));
  function paint(){
    const points=handles.map((handle,i)=>{
      const x=value[i*2],y=value[i*2+1],point=(100*x)+' '+(100*(1-y));
      handle.style.left=(100*x)+'%';
      handle.style.top=(100*(1-y))+'%';
      arms[i].setAttribute('d',(i?'M100 0L':'M0 100L')+point);
      const name=(i?'结束':'起始')+'控制点，时间 '+x.toFixed(3)+'，进度 '+y.toFixed(3);
      handle.setAttribute('aria-label',name);
      handle.title=name+'。拖动或用方向键微调，按住 Shift 加大步幅';
      labels[i].textContent=x.toFixed(2)+', '+y.toFixed(2);
      labels[i].title='选中'+name;
      return point;
    });
    stroke.setAttribute('d','M0 100C'+points.join(' ')+' 100 0');
  }
  function apply(i,x,y){
    x=bounded(x);y=bounded(y);
    if(value[2*i]===x&&value[2*i+1]===y)return;
    const keyboard=!drag;
    if(keyboard||!drag.changed){
      if(drag)drag.changed=true;
      callbacks.start();
    }
    value[2*i]=x;value[2*i+1]=y;
    paint();
    callbacks.change(value.slice());
    if(keyboard)callbacks.end();
  }
  function finish(){
    if(!drag)return;
    const {handle,id,changed}=drag;
    drag=null;
    if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);
    if(changed)callbacks.end();
  }
  function update(next,disabled=false){
    if((!next||disabled)&&drag)finish();
    container.hidden=!next;
    locked=disabled||!next;
    container.classList.toggle('isLocked',locked);
    for(const b of [...handles,...labels])b.disabled=locked;
    if(!next){value=null;return}
    if(value&&value.every((v,i)=>v===next[i]))return;
    value=next.slice();
    paint();
  }
  // The host editor routes keyboard events during window capture.
  update.keydown=e=>{
    if(locked||e.defaultPrevented)return false;
    const i=handles.indexOf(container.getRootNode().activeElement);
    if(i<0)return false;
    if(drag){
      if(e.key==='Escape'){
        e.preventDefault();
        if(drag.changed)apply(i,drag.x,drag.y);
        finish();
      }
      return true;
    }
    if(e.ctrlKey||e.metaKey||e.altKey)return false;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,-1],ArrowUp:[0,1]}[e.key];
    if(!delta)return false;
    e.preventDefault();
    const step=e.shiftKey ? .1 : .01;
    apply(i,value[i*2]+delta[0]*step,value[i*2+1]+delta[1]*step);
    return true;
  };
  for(const [i,handle] of handles.entries()){
    // Either readout can select its handle, even if they occupy the same point.
    labels[i].onclick=()=>handle.focus({preventScroll:true});
    handle.onkeydown=update.keydown;
    handle.onpointerdown=e=>{
      if(locked||drag||e.button!==0||!e.isPrimary)return;
      const {width,height}=plot.getBoundingClientRect();
      if(!width||!height)return;
      e.preventDefault();
      handle.focus({preventScroll:true});
      handle.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,handle,width,height,px:e.clientX,py:e.clientY,
        x:value[i*2],y:value[i*2+1],changed:false};
    };
    handle.onpointermove=e=>{
      if(drag?.id!==e.pointerId||drag.handle!==handle)return;
      apply(i,drag.x+(e.clientX-drag.px)/drag.width,drag.y-(e.clientY-drag.py)/drag.height);
    };
    handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=e=>{
      if(drag?.id===e.pointerId&&drag.handle===handle)finish();
    };
  }
  return update;
}
