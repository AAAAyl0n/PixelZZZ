// Both selectors use the same scene without changing the current encounter.
const Biomes=(()=>{
 const choices=[
   ['meadow','原野草地','leaf'],
   ['stream','芦苇浅溪','waves'],
   ['roof','旧城天台','roof']
 ];
 const query=new URLSearchParams(location.search).get('scene');
 let i=Math.max(0,choices.findIndex(([key])=>key===(query==='garden'?'stream':query)));
 function mount(){
   const buttons=[$('biome'),$('phoneBiome')];
   function label(){
     const [,name,icon]=choices[i];
     for(const b of buttons){
       b.querySelector('b').textContent=name;
       b.querySelector('i').dataset.icon=icon;
       for(const s of b.querySelectorAll('[data-icon]'))s.innerHTML=uiGlyph(s.dataset.icon);
       b.setAttribute('aria-label','切换场景，当前为'+name);
       b.title='切换至'+choices[(i+1)%choices.length][1]
     }
   }
   function swap(){
     i=(i+1)%choices.length;
     Stream.reset();
     if(Rooftop.enabled)Duel.fitRoof();
     if(Stream.enabled){
       Quarry.fitStream();
       Quarry.constrain(hero);
       for(const v of Duel.targets())Quarry.constrain(v)
     }
     Turf.reset();label();
     const u=new URL(location.href);
     u.searchParams.set('scene',choices[i][0]);
     try{history.replaceState(history.state,'',u)}catch{} // file: previews may disallow URL changes.
   }
   for(const b of buttons)b.onclick=swap;
   label()
 }
 return {mount,get current(){return choices[i][0]}}
})();
