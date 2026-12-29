module.exports=function clock(patch,read){
 patch('const pose=({d=4,head=d,weapon=0,',read('motion-clock.js')+`
const pose=opts=>StudioMotion.poseClock(opts,solvePose,stages[opts.weapon??0][opts.move??0]);
const solvePose=({d=4,head=d,weapon=0,`);
 // The simulation retains its native contact clock. Only advance that
 // clock after the editor's inserted ticks have elapsed.
 patch('attack:seq,frame:-plant,','attack:seq,frame:-plant,editFrame:-plant,');
 patch(' let next=Math.min(seq.frames,prev+dt*60);',` const config=StudioMotion.strikeConfig(seq,a),warped=!!config?.holds?.length;
 const startEdit=warped?a.editFrame??StudioMotion.project(config,prev):prev;
 const nextEdit=Math.min(seq.frames+(config?.holds?.length||0),startEdit+dt*60);
 let next=warped?StudioMotion.nativeAt(config,nextEdit):nextEdit;`);
 // Split fractional steps at the link just like at a hit, in editor time.
 // Never advance both the outgoing and incoming root for the same delta.
 patch('const boundary=seq.contacts.find(([h])=>prev<h&&next>h);',`const boundary=seq.contacts.find(([h])=>prev<h&&next>h)??
   (prev<seq.link&&next>seq.link&&!Duel.ended&&(a.queue||attackHeld())?[seq.link]:null);`);
 patch('const until=(boundary[0]-prev)/60;', 'const until=(StudioMotion.project(config,boundary[0])-startEdit)/60;');
 patch(",extra=prev<seq.link?next-seq.link:0;", ";");
 patch("   if(extra>1e-5)advanceStrike(a,md,extra/60);\n", "");
 patch(' a.frame=next;\n const lastHit=', ' a.frame=next;a.editFrame=warped?Math.round(nextEdit*1e8)/1e8:next;\n const lastHit=');
 patch('let p=Hero.sampleStroke(weapon,a.move,a.frame,a.strike,a.mask,a.entry);',`let p=Hero.sampleStroke(weapon,a.move,a.frame,a.strike,a.mask,a.entry);
 if(StudioMotion.strikeConfig(a.attack,a)?.holds?.length)p.editFrame=a.editFrame;`);
 patch('a.run=mod(a.run+dt*cap(a.stride*2)*','a.run=mod(a.run+dt*StudioMotion.rate(weapon,sprint,a.d)*cap(a.stride*2)*');
};
