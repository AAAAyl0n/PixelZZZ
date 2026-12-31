const fs=require('node:fs'),path=require('node:path');
const read=id=>fs.readFileSync(path.join(__dirname,id),'utf8');
module.exports=function panelSource(){
  // Reuse the workshop's canvas math, drag handles and timeline interactions.
  const src=read('../author/studio.js');
  const project=JSON.parse(read('../../../assets/motions.json'));
  if(project.format!=='Project-PixelZ/Motion'||project.version!==7||project.openings!==1)
    throw Error('Expected a version 7 motion backup with separate opening attacks');
  // Embed motion tracks only. The editor session and undo history stay local.
  const motions=JSON.stringify(project.sets).replace(/</g,'\\u003c');
  function extract(a,b){
    const start=src.indexOf(a),stop=src.indexOf(b,start+1);
    if(start<0||stop<=start)throw Error('Motion studio source mismatch '+a);
    return src.slice(start,stop);
  }
  const canvas=extract('function canvas(id){','function draw(){');
  const pointer=extract('function coords(e){','const scene=$(\'scene\'),strip=');
  return read('motion-curve.js')+'\n'+read('motion-panel.js')
    .replace('/*PROJECT_MOTIONS*/{}',()=>motions)
    .replace('/*BACKUP*/',()=>read('motion-backup.js'))
    .replace('/*CANVAS*/',()=>canvas)
    .replace('/*JOINS*/',()=>read('motion-joins.js'))
    .replace('/*WEAPON*/',()=>read('motion-dial.js')+'\n'+read('motion-blade.js'))
    .replace('/*INSERT*/',()=>read('motion-insert.js'))
    .replace('/*TRACKS*/',()=>read('motion-tracks.js'))
    .replace('/*POINTER*/',()=>pointer+'\n'+read('motion-pointer.js')+'\n'+read('motion-ruler.js'));
};
