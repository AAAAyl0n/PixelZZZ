// Build the header mark from the same front sprite as the game, before
// per-player edits. Keep adjacent same-colour cells in one SVG path.
const {w,h,v}=require('./head.cjs').front;
const paths=new Map();
for(let y=0;y<h;y++)for(let x=0;x<w;){
  const c=v[y*w+x],start=x++;
  while(x<w&&v[y*w+x]===c)x++;
  if(c)paths.set(c,(paths.get(c)||'')+'M'+start+' '+y+'h'+(x-start)+'v1H'+start+'z');
}
module.exports='<svg class="anby-logo" aria-hidden="true" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges">'+
  Array.from(paths,([color,d])=>'<path fill="#'+color.toString(16).padStart(6,'0')+'" d="'+d+'"/>').join('')+'</svg>';
