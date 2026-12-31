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
  html=require('./motion-rig.cjs')(html);
  const pixels=JSON.parse(read('../../../assets/pixels.json'));
  if(pixels.format!=='Project-PixelZ/Pixels'||![1,2].includes(pixels.version)||!Array.isArray(pixels.edits))
    throw Error('Expected a pixel editor backup in assets/pixels.json');
  const pixelData=JSON.stringify(pixels).replace(/</g,'\\u003c');
  const body='<style>'+['editor','motion','motion-curve','motion-joins','motion-blade','compact'].map(id=>read(id+'.css')).join('\n')+'</style>'+read('editor.html')+read('motion.html');
  const editor='\n;(()=>{\n'+read('names.js')+'\n'+read('editor.js')
    .replace('/*PROJECT_PIXELS*/null',()=>pixelData)
    .replace('/*VIEW*/',()=>JSON.stringify(body)).replace('/*SIZING*/',()=>read('resize.js')).replace('/*MOTION*/',()=>require('./motion-build.cjs')())+'\n})();\n';
  hook('</script></body>',editor+'</script></body>');
  return html;
};
