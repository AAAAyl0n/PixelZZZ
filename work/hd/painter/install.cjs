const fs=require('fs'),path=require('path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
module.exports=function install(html){
  function hook(find,replacement){
    if(!html.includes(find))throw Error('Pixel editor hook not found: '+find);
    html=html.replace(find,()=>replacement);
  }
  // Keep independent arrays even when an unchanged part started in the same palette.
  hook(" const b=$('identity'),icon=", 
    " for(const [id,p] of Object.entries(Parts))if(!id.startsWith('m_')&&!id.startsWith('b_')&&!Object.hasOwn(lime,id)){brown[id]=p.v;lime[id]=p.v.slice()}\n const b=$('identity'),icon=");
  hook("icon=b.querySelector('canvas'),face=icon.getContext('2d');","icon=b.querySelector('canvas');");
  hook("   face.clearRect(0,0,32,32);",
    "   redrawIcons();\n   if(ready){refresh();update(0)}\n }\n"+read('portrait.js')+"\n function redrawIcons(){");
  hook('   if(ready){refresh();update(0)}\n }\n const change=()=>select(', ' }\n const change=()=>select(');
  hook(' let previousWeapon=0;', ' let previousWeapon=0,applyShape=()=>{};');
  hook('for(const [k,v] of Object.entries(skin))Parts[k].v=v;', "for(const [k,v] of Object.entries(skin)){Parts[k].v=v;applyShape(silver?'silver':'classic',k)}");
  hook(' return {select}\n})();',' return {select,roster,redrawIcons,drawHeadIcon,classic:brown,silver:lime,bindShapes(fn){applyShape=fn}}\n})();');
  hook('if(sy>1&&hasSilver()', 'if(!Parts[id].customSize&&sy>1&&hasSilver()');
  hook("const stamp=id==='blade'?", "const stamp=Parts[id].customSize?null:id==='blade'?");
  const oldIcon=html.slice(html.indexOf('   icon.width=icon.height=32;\n   if(manato){'),html.indexOf('   for(const [j,canvas] of [...document.querySelectorAll(\'#weapons canvas\')'));
  if(!oldIcon.includes('Hero.draw(face,16'))throw Error('Missing portrait rendering block');
  hook(oldIcon,'   drawHeadIcon(icon,isManato()?Parts.m_front:Parts.front);\n');
  hook(' update(dt*speed);loopId=', ' if(!window.pixelPainting)update(dt*speed);loopId=');
  hook('if(col){pix[j*W+i]=col;', 'if(col){if(opts.pickPart?.index===j*W+i)opts.pickPart.id=id;pix[j*W+i]=col;');
  // Zero is transparent in the rig. A bit outside RGB represents opaque black.
  hook('let r=v>>16,g=v>>8&255,b=v&255;', 'let r=(v>>16)&255,g=v>>8&255,b=v&255;');
  hook("p.v[v*p.w+u].toString(16)", "(p.v[v*p.w+u]&0xffffff).toString(16)");
  hook('</button></nav>','</button><button id="paintOpen" title="画板 (E)"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m4 16-1 5 5-1L21 7l-4-4zM14 6l4 4"/></svg>画板</button></nav>');
  hook("document.querySelectorAll('#views button').forEach((b,i)=>b.onclick", "document.querySelectorAll('#views button[data-mode]').forEach((b,i)=>b.onclick");
  hook('</head>','<style>#views #paintOpen{display:inline-flex;gap:5px;align-items:center;white-space:nowrap}#views #paintOpen svg{width:15px;height:15px}#views{white-space:nowrap}@media(max-width:1080px){#views #paintOpen svg{display:none}#views button{padding-inline:10px}}@media(max-width:900px){header #identity span{display:none}}@media(max-width:730px){#views #paintOpen{justify-content:center}header #identity span{display:inline}#views button{padding-inline:6px}}</style></head>');
  html=require('./motion-rig.cjs')(html);
  const body='<style>'+['editor','motion','motion-curve','motion-joins','motion-blade'].map(id=>read(id+'.css')).join('\n')+'</style>'+read('editor.html').replace('<!--ANBY_LOGO-->',require('../silver/brand.cjs'))+read('motion.html');
  const editor='\n;(()=>{\n'+read('names.js')+'\n'+read('editor.js').replace('/*VIEW*/',()=>JSON.stringify(body)).replace('/*SIZING*/',()=>read('resize.js')).replace('/*MOTION*/',()=>require('./motion-build.cjs')())+'\n})();\n';
  hook('</script></body>',editor+'</script></body>');
  return html;
};
