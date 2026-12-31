// Offline ElevenLabs sheets. Keep ambience on a separate gain stage
// so a foreground cue can clear space without pumping other strikes.
const effectsData='data:audio/mpeg;base64,{{audio/combat.mp3}}';
const foleyData='data:audio/mpeg;base64,{{audio/foley.mp3}}';
const jadeData='data:audio/mpeg;base64,{{audio/jade.mp3}}';
const stoneData='data:audio/mpeg;base64,{{audio/stone.mp3}}';
let ac,bank,foley,mixBus,soundOn=false,decoding=false,logSfx=null;

// Source offset, duration, rate, gain. Reserve the ringing steel for a
// perfect parry. Hide, horn and dry chitin are mixed into the contact cues only.
// Decode the rupture separately so editing it never transcodes old hits.
// Three half-second slots, each with a 30 ms lead before the first crack.
const jadeStart=28.25,stoneStart=30;
const clips={
 stoneChip:[stoneStart+.03,.278,1,1],
 stoneChip2:[stoneStart+.38,.278,1,.95],
 stoneChip3:[stoneStart+.73,.278,1,.91],
 stoneFall:[stoneStart+1.08,1.032,1,1],
 stoneFall2:[stoneStart+2.21,1.032,1,1],
 stoneFall3:[stoneStart+3.34,1.032,1,1],
 jadeBreak:[jadeStart+.03,.438,1,.97],
 jadeBreak2:[jadeStart+.53,.438,1,1],
 jadeBreak3:[jadeStart+1.03,.438,1,.98],
 steel:[0.036,0.256,1,0.4557],
 quick:[0.344,0.207,1,0.4156],
 swing:[0.603,0.419,1,0.5479],
 flick:[1.074,0.178,1,0.4883],
 hit:[1.304,0.349,1,0.8885],
 pierce:[1.705,0.271,1,0.8673],
 crush:[2.028,0.508,1,0.9912],
 slash:[2.588,0.342,1,0.8824],
 punch:[2.982,0.339,1,0.9145],
 armor:[3.373,0.337,1,0.791],
 guard:[3.762,0.372,1,0.8583],
 block:[4.186,0.161,1,0.5671],
 pistol:[4.399,0.287,1,0.6818],
 bullet:[4.738,0.154,1,0.5536],
 steel2:[4.944,0.256,1,0.4557],
 quick2:[5.252,0.207,1,0.4156],
 swing2:[5.511,0.419,1,0.5479],
 flick2:[5.982,0.178,1,0.4883],
 hit2:[6.212,0.349,1,0.8885],
 pierce2:[6.613,0.271,1,0.8673],
 crush2:[6.936,0.508,1,0.9912],
 slash2:[7.496,0.342,1,0.8824],
 punch2:[7.89,0.339,1,0.9145],
 armor2:[8.281,0.337,1,0.791],
 guard2:[8.67,0.372,1,0.8583],
 block2:[9.094,0.161,1,0.5671],
 pistol2:[9.307,0.287,1,0.6818],
 bullet2:[9.646,0.154,1,0.5536],
 steel3:[9.852,0.256,1,0.4557],
 quick3:[10.16,0.207,1,0.4156],
 swing3:[10.419,0.419,1,0.5479],
 flick3:[10.89,0.178,1,0.4883],
 hit3:[11.12,0.349,1,0.8885],
 pierce3:[11.521,0.271,1,0.8673],
 crush3:[11.844,0.508,1,0.9912],
 slash3:[12.404,0.342,1,0.8824],
 punch3:[12.798,0.339,1,0.9145],
 armor3:[13.189,0.337,1,0.791],
 guard3:[13.578,0.372,1,0.8583],
 block3:[14.002,0.161,1,0.5671],
 pistol3:[14.215,0.287,1,0.6818],
 bullet3:[14.554,0.154,1,0.5536],
 parry:[14.76,1.01,1,0.9359],
 shatter:[15.822,0.695,1,0.9466],
 split:[16.569,0.265,1,0.4599],
 critical:[16.886,0.344,1,0.7756],
 returnEdge:[17.282,0.533,1,0.9282],
 plantHeavy:[17.867,0.54,1,0.7181],
 pushHeavy:[18.459,0.401,1,0.8407],
 arm:[18.912,0.365,1,0.5173],
 sweepHeavy:[19.329,0.527,1,0.5804],
 vanish:[19.908,0.66,1,0.7828],
 surge:[20.62,0.317,1,0.4638],
 landing:[20.989,0.884,1,0.7697],
 dash:[21.925,0.371,1,0.4626],
 dash2:[22.348,0.375,1,0.4626],
 wave:[22.775,1.143,1,0.5715],
 spike:[23.97,0.359,1,0.5116],
 spike2:[24.381,0.358,1,0.4998],
 glint:[24.791,0.265,1,0.4352],
 raise:[25.108,0.184,1,0.2404],
 step:[25.344,0.259,1,0.1488],
 step2:[25.655,0.264,1,0.1542],
 step3:[25.971,0.259,1,0.1488],
 roar:[26.282,0.851,1,0.2921],
 roar2:[27.185,0.872,1,0.2894]
};
const fieldClips={
 wind:[0,10.91,1,0.086],
 birds:[11.002,12.26,1,0.024]
};
// Keep contact transients dry and centred. The field return only carries
// filtered early reflections. Rebuild it if the recording context changes.
let movement,returnBus;
const softCues=new Set(['flick','steel','quick','swing','arm','sweepHeavy','roar','dash','step','surge','landing','wave']);
const focusCues=new Set(['stoneFall','jadeBreak','parry','guard','crush','hit','pierce','pushHeavy','slash','punch','armor','critical','returnEdge','shatter','vanish']);
function createMix(ctx){
 const bus=ctx.createDynamicsCompressor();
 bus.threshold.value=-8;bus.knee.value=7;bus.ratio.value=7;
 bus.attack.value=.002;bus.release.value=.091;
 const master=ctx.createGain();master.gain.value=.96;
 bus.connect(master);master.connect(ctx.destination);
 movement=ctx.createGain();movement.connect(bus);
 // Use an independent deterministic sequence. Audio never spends combat RNG.
 const ir=ctx.createBuffer(2,Math.ceil(.385*ctx.sampleRate),ctx.sampleRate);
 let seed=1957;
 for(let ch=0;ch<2;ch++){
   const out=ir.getChannelData(ch);
   for(let i=0;i<out.length;i++){
     const t=i/ctx.sampleRate;
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     if(t>.029)out[i]=(seed/2147483648-1)*Math.exp(-t/.067)*.47/Math.sqrt(ctx.sampleRate)
   }
   for(const [at,level] of (ch?[[.021,.13],[.044,-.087],[.079,.053]]:[[.017,.121],[.038,-.082],[.061,.062]]))
     out[Math.round(at*ctx.sampleRate)]=level
 }
 const air=ctx.createConvolver();air.normalize=false;air.buffer=ir;
 const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=5200;
 returnBus=ctx.createBiquadFilter();returnBus.type='highpass';returnBus.frequency.value=295;
 returnBus.connect(low);low.connect(air);air.connect(bus);
 return bus
}
let fieldBus,quietUntil=0;
function startField(){
 if(!ac||!bank||fieldBus?.context===ac)return;
 fieldBus=ac.createGain();fieldBus.connect(mixBus);
 const now=ac.currentTime;
 quietUntil=0;
 fieldBus.gain.setValueAtTime(0,now);
 fieldBus.gain.linearRampToValueAtTime(1,now+.48);
 for(const [start,span,rate,level] of Object.values(fieldClips)){
   const s=ac.createBufferSource(),gain=ac.createGain();
   s.buffer=bank;s.loop=true;s.loopStart=start;s.loopEnd=start+span;
   s.playbackRate.value=rate;gain.gain.value=level;
   s.connect(gain);gain.connect(fieldBus);s.start(now,start)
 }
}
function duckField(now){
 // Hold under automatic fire. Ramp back gradually after a quiet beat.
 const p=fieldBus?.gain;
 if(!p||now<quietUntil-.21)return;
 quietUntil=now+.32;
 if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);
 else p.cancelScheduledValues(now);
 p.setTargetAtTime(.5,now,.022);
 p.setTargetAtTime(1,quietUntil,.36)
}
// Variation stays off the simulation's RNG. Vary adjacent strikes even
// when consecutive foes or bullets use the same sound.
const takes={},pitch=[1,.958,1.036,.986,1.062,.941,1.018];
function sound(n,x=hero.x,speed=1,volume=1,delay=0,offset=0){
 const take=takes[n]||0;
 const count=clips[n+'3']?3:clips[n+'2']?2:1;
 const alt=take%count;
 const [at,span,base,level]=clips[alt?n+(alt+1):n];
 takes[n]=(take+1)%(pitch.length*count);
 const rate=base*speed*(n==='parry'?1:pitch[take%pitch.length]),gain=level*volume;
 const pan=cap(offset+(x-hero.x)/(n==='bullet'?840:350),-.62,.62);
 if(logSfx)logSfx(n,at,span,rate,gain,delay,pan);
 if(!ac||!soundOn||!foley||paused)return;
 const s=ac.createBufferSource(),v=ac.createGain(),now=ac.currentTime+delay,end=now+span/rate;
 const focused=focusCues.has(n);
 if(focused){
   // Make space at contact without lowering the next enemy's entire cue.
   const g=movement.gain;
   if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else g.cancelScheduledValues(now);
   g.setTargetAtTime(n==='parry'||n==='shatter'?.23:.49,now,.004);
   g.setTargetAtTime(1,now+.067,.043)
 }
 if(n!=='step'&&n!=='raise')duckField(now);
 s.buffer=foley;s.playbackRate.value=rate;
 v.gain.setValueAtTime(0,now);v.gain.linearRampToValueAtTime(gain,now+.0006);
 v.gain.setValueAtTime(gain,end-.014);v.gain.linearRampToValueAtTime(0,end);
 s.connect(v);
 const dest=softCues.has(n)?movement:mixBus;
 if(ac.createStereoPanner){
   const p=ac.createStereoPanner();p.pan.value=pan;v.connect(p);p.connect(dest)
 }else v.connect(dest);
 if(focused||n==='pistol'||n==='landing'||n==='spike')v.connect(returnBus);
 s.start(now,at,span);s.stop(end)
}
// Blade air starts independently of the collision. Leads are measured in
// 60 Hz frames on the edited clock, also during the faster parry return.
const airLeads={cut:[6],thrust:[4.5],riposte:[5,5,6],cleave:[9],rise:[7.5],sweep:[8],vault:[6,5]};
function windFrame(seq,i,config,rate=1){
 const lead=airLeads[seq.kind]?.[i]??3;
 const frame=j=>config?StudioMotion.project(config,seq.contacts[j][0]):seq.contacts[j][0];
 return Math.max((i?frame(i-1):0)+.03,frame(i)-lead*rate)
}
function weaponAir(seq,i,w,x){
 const n=w===1?'flick':w===2?'swing':seq.kind==='thrust'?'quick':'steel';
 const speed=seq.kind==='vault'?(i?1.2:1.13):seq.kind==='rise'?1.1:
   seq.kind==='riposte'?(i===2?.93:1.1):1;
 sound(n,x,speed)
}
// One dominant event per simultaneous contact. An accent describes the
// outcome while the weapon attack remains audible underneath.
function contactSound(e,h){
 const x=h.at.x,bullet=e.weap===1,delay=bullet?.023:0;
 if(h.clash){sound('parry',x);return}
 if(h.kind==='guard'){
   // The shoulder check supplies the body thump. Keep just the horn knock above it.
   const pushing=e.target.resolve?.push?.shove&&!bullet;
   sound(bullet?'block':'guard',x,e.weap===2?.86:1,pushing?.58:1,delay);return
 }
 const player=e.target===hero,heavy=e.weap===2;
 const base=player?'punch':bullet?'bullet':h.kind==='local'&&!h.crit?'armor':
   heavy?'crush':e.cold?'slash':e.profile.cue||'hit';
 const pitch=player?(h.impact>45?.79:1):heavy?(h.impact>=80?.84:h.down?.96:1.09):1;
 const split=h.kind==='break',kill=h.kind==='death'&&!player;
 let level=split?.69:h.riposte?.81:h.crit?.59:1;
 if(heavy&&h.impact<55)level*=.8;
 if(player&&e.profile.ground)level*=.81;
 sound(base,x,pitch,level,delay);
 if(split)sound('shatter',x,1,.95,delay+.009);
 else if(h.riposte)sound('returnEdge',x,bullet?1.18:heavy?.84:1,.92,delay+.011);
 else if(h.crit)sound('critical',x,heavy?.91:1,bullet?.42:.76,delay+.005);
 else if(!player&&!kill){
   const r=e.target.resolve;
   // Crossing into low poise cues one hairline crack, never one per bullet.
   if(r.poise<=r.max*.24&&r.poise+h.loss>r.max*.24)sound('split',x,1,.87,delay+.038)
 }
 if(kill)sound('vanish',x,e.target.form==='heavy'?.84:1.09,h.crit?.66:.86,delay+.049)
}
function audioEnable(on){
 soundOn=on;
 $('speaker').setAttribute('d',on?'M16 8a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14':'m16 10 5 5m0-5-5 5');
 $('audio').title=on?'关闭声音 (M)':'开启声音 (M)';$('audio').setAttribute('aria-label',$('audio').title);
 $('audio').setAttribute('aria-pressed',String(on));
 if(!on||paused){if(ac)ac.suspend();return}
 if(!ac){ac=new AudioContext({latencyHint:'interactive'});mixBus=createMix(ac)}
 if(!decoding&&(!foley||!bank)){
   decoding=true;
   const decode=data=>ac.decodeAudioData(Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0)).buffer);
   Promise.all([foleyData,effectsData,jadeData,stoneData].map(decode)).then(([hits,field,jade,stone])=>{
     // Keep the original sheets sample-identical and append the pillar cues.
     const index=t=>Math.round(t*ac.sampleRate);
     const sheet=ac.createBuffer(1,index(stoneStart)+stone.length,ac.sampleRate);
     sheet.copyToChannel(hits.getChannelData(0),0);
     sheet.copyToChannel(jade.getChannelData(0),0,index(jadeStart));
     sheet.copyToChannel(stone.getChannelData(0),0,index(stoneStart));
     foley=sheet;bank=field;startField()
   }).catch(()=>audioEnable(false)).finally(()=>{decoding=false})
 }
 ac.resume()
}
