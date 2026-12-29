// Re-cut the existing effects recording. All offsets refer to the dry
// recording, so the standalone arena needs neither a fetch nor music.
function billyReport(hand){
 if(paused||(!logSfx&&(!ac||!soundOn||!bank)))return;
 const now=ac?.currentTime||0;
 const rate=(hand ? .982 : 1.018)*(.974+Math.random()*.052);
 // Start just inside the transient, discarding the original swing lead-in.
 // Keep the short hard peak well ahead of the slide and the field return.
 function cut(delay,at,span,speed,level,decay){
   level*=.78;
   const start=now+delay,play=speed*rate,duration=span/play;
   if(logSfx)logSfx('pistol',at,span,play,level,delay);
   if(!ac||!soundOn||!bank)return;
   const v=ac.createGain(),s=ac.createBufferSource();
   s.buffer=bank;s.playbackRate.value=play;
   const env=v.gain;
   env.setValueAtTime(0,start);
   env.linearRampToValueAtTime(level,start+.00034);
   env.exponentialRampToValueAtTime(level*decay,start+.91*duration);
   env.linearRampToValueAtTime(0,start+duration);
   s.connect(v);v.connect(ac.destination);
   s.start(start,at,span);
 }
 cut(0,1.111,.036,1.1,1.62,.014);
 cut(.00038,1.154,.074,1.78,1.40,.045);
 cut(.0008,1.156,.097,1.06,1.61,.030);
 cut(.0017,5.897,.103,.73,2.27,.016);
 cut(.0023,1.128,.067,.36,1.38,.008);
 cut(.018,1.162,.102,.77,.54,.055);
 cut(.048,1.175,.041,1.72,.27,.051);
 cut(.059,1.117,.258,.72,.36,.052);
 cut(.084,5.869,.322,.76,.62,.033);
 cut(.110,1.163,.16,.45,.17,.040);
}
