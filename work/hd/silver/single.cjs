'use strict';

// The standalone arena and the editor's embedded arena share this adapter.
// It is deliberately independent of Wardrobe: an exported skin is fixed.
function fighterUI(){
  const single=isSilverHero();
  names[0]=single?'单手剑':'直剑';
  document.querySelector('#views [data-mode="2"]').hidden=single;
  game.setAttribute('aria-label','演武场，方向键移动，Shift 闪步后疾跑，停步结束，J 连击'+(single?'，单手剑':'，数字键切换武器'));
  for(const [i,el] of [...$('weapons').children].entries()){
    el.hidden=el.disabled=single&&i!==0;
    if(!i){
      el.childNodes[1].nodeValue=names[0];
      el.querySelector('kbd').hidden=single;
      el.title=single?'安比 · 单手剑':'切换直剑';
    }
  }
}

// Step in, play the actual three linked strokes, circle to the other flank.
// The mirrored pass ends at the starting position without an equipment swap.
function silverPass(){return .48+comboLen(0)+1.85}
function silverDemo(t){
  const half=silverPass(),left=t<half,d=left?0:4,sign=left?1:-1;
  const local=t%half,elapsed=local-.48,total=comboLen(0);
  if(elapsed<0){
    const u=local/.48,k=ease(u);
    return runPose(0,700-sign*(106-12*k),341,d,d,20*u,Math.sin(Math.PI*u)*.75);
  }
  // sequence() uses the same braced displacement and collision limit as
  // the original sword demo. Only the wrist snapshot depends on the side.
  const x=sequence(0,Math.min(total,elapsed)).x;
  if(elapsed<total){
    const entry=Hero.snap(point(0,0,d,'idle',0,0,{weapon:0}));
    return {...Hero.series(0,elapsed*60,d,-1,entry),x:left?x:1400-x,y:341};
  }
  const u=cap((elapsed-total)/1.85),z=ease(u),radius=mix(700-x,106,z);
  const bearing=d+4*z;
  return runPose(0,700-sign*radius*Math.cos(Math.PI*z),341-sign*64*Math.sin(Math.PI*z),
    bearing-2,bearing,76*z,ease(z/.11)*ease((1-z)/.11),.29*Math.sin(Math.PI*z));
}
function silverCues(from,to){
  for(const pass of [0,1]){
    let start=.48+pass*silverPass();
    for(const seq of Hero.stages[0]){
      for(const [i,[h]] of seq.contacts.entries()){
        const due=start+h/60,draw=start+windFrame(seq,i)/60;
        if(from<draw&&to>=draw)weaponAir(seq,i,seq.heavy?2:0);
        if(from<due&&to>=due)impact(clock,pass?4:0,0,hits,false,seq.kind==='riposte',null,i,null,seq);
      }
      start+=seq.link/60;
    }
  }
}
function apply(html){
  function sub(a,b){
    if(html.indexOf(a)<0||html.indexOf(a)!==html.lastIndexOf(a))throw Error('single: '+a);
    html=html.replace(a,()=>b);
  }
  let functions=[fighterUI,silverPass,silverDemo,silverCues].map(f=>f.toString()).join('\n');
  const hasReference=html.includes('<button data-mode="2">');
  if(!hasReference)functions=functions.replace(`document.querySelector('#views [data-mode="2"]').hidden=single;`,'');
  sub("const names=['直剑','双匕','弯刀']",functions+`
const isSilverHero=()=>Parts.front.variant==='silver';
const arenaMove=(w,i)=>isSilverHero()?['反手横斩','正手突刺','落雷斩'][i]:Hero.stages[w][i].name;
const names=[isSilverHero()?'单手剑':'直剑','双匕','弯刀']`);
  sub('function demo(t){','function demo(t){\n if(isSilverHero())return silverDemo(t);');
  sub('function cueAuto(from,to){','function cueAuto(from,to){\n if(isSilverHero())return silverCues(from,to);');
  sub('if(autoTime>=reel){autoTime-=reel;',`const period=isSilverHero()?2*silverPass():reel;
    if(autoTime>=period){autoTime-=period;`);
  sub('function changeWeapon(k){','function changeWeapon(k){\n if(isSilverHero())return;');
  sub('function setMode(v){','function setMode(v){'+(hasReference?'':'if(v===2)return;')+'\n if(v===2&&isSilverHero())return;');
  sub('function refreshWeapon(){','function refreshWeapon(){fighterUI();');
  sub('const inSprintLab=()=>mode===1&&weapon===1&&inspect===1&&inspectSprint;',
      'const inSprintLab=()=>mode===1&&(weapon===1||isSilverHero())&&inspect===1&&inspectSprint;');
  sub("if(i===1&&weapon===1)btn('疾跑',()=>pick(1,true),inSprintLab(),'双匕向前疾跑')",
      "if(i===1&&(weapon===1||isSilverHero()))btn('疾跑',()=>pick(1,true),inSprintLab(),names[weapon]+'向前疾跑')");
  sub("<span><kbd>1 – 3</kbd> 换武器</span>'",`'+(isSilverHero()?'':'<span><kbd>1 – 3</kbd> 换武器</span>')`);
  sub("Hero.stages[weapon][p.move].name+'  ·  '+p.phase:''","arenaMove(weapon,p.move)+'  ·  '+p.phase:''");
  return html;
}
module.exports={apply};
