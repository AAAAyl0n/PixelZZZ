'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Keep the original illustration intact. The HUD crops it in its existing clip path.
module.exports = function addManatoHud(html) {
  const start = html.indexOf('const CombatHUD=(()=>{');
  const end = html.indexOf('function drawStamina(a)', start);
  if (start < 0 || end < start) throw new Error('CombatHUD not found');
  let hud = html.slice(start, end);
  if (hud.includes('const manatoFace=')) return html;
  const change = (before, after) => {
    if (!hud.includes(before)) throw new Error('CombatHUD missing ' + before);
    hud = hud.replace(before, () => after);
  };
  const texture = fs.readFileSync(path.join(__dirname, '../../../assets/portraits/manato.png'), 'base64');
  change('const ready=face.decode();', `const manatoFace=new Image();
 manatoFace.src='data:image/png;base64,${texture}';
 const ready=Promise.all([face.decode(),manatoFace.decode().catch(()=>{})]);`);
  change('const silver=isSilverHero(),hurt=', `const manato=Parts.front.variant==='manato',silver=isSilverHero(),hurt=`);
  change('const key=[silver,life,', `const portrait=manato?manatoFace:silver?face:null;
   const loaded=portrait&&portrait.complete&&portrait.naturalWidth>0;
   const key=[manato,silver,loaded,life,`);
  change('if(silver)c.drawImage(face,508,93,201,74,66,7,163,59);else brown(c);',
    `if(!portrait)brown(c);
   else if(loaded){
     if(manato)c.drawImage(manatoFace,303,97,132,48,66,7,163,59);
     else c.drawImage(face,508,93,201,74,66,7,163,59);
   }`);
  change("(silver?'安比':'棕发剑士')", "(manato?'狛野真斗':silver?'安比':'棕发剑士')");
  return html.slice(0, start) + hud + html.slice(end);
};
