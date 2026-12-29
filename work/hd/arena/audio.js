const  effectsData='data:audio/mpeg;base64,{{audio/combat.mp3}}';
let ac,bank,soundOn=false,decoding=false,interacted=false,logSfx=null;

const clips={
 flick:[1.041,.186,2.15,.34],swing:[1.044,.39,.97,.56],steel:[1.035,.245,1.41,.48],hit:[1.094,.48,.86,.94],crush:[1.09,.69,.64,1.08],
 ice:[5.45,1.93,1.44,.95],glint:[1.092,.39,1.56,.77],shade:[5.681,1.6,1.4,1.1],
 dash:[5.646,.89,2.04,.66],pool:[5.164,2.88,.62,1.4]
};
function sound(n){
 let [at,span,rate,gain]=clips[n];rate*=.93+Math.random()*.14;
 if(logSfx)logSfx(n,at,span,rate,gain);
 if(!ac||!soundOn||!bank||paused)return;
 const v=ac.createGain(),s=ac.createBufferSource(),now=ac.currentTime;
 s.buffer=bank;s.playbackRate.value=rate;
 v.gain.setValueAtTime(0,now);v.gain.linearRampToValueAtTime(gain,now+.012);
 v.gain.setValueAtTime(gain,now+span*.6/rate);v.gain.linearRampToValueAtTime(0,now+span/rate);
 s.connect(v);v.connect(ac.destination);s.start(now,at,span)
}
function audioEnable(on){
 interacted=true;soundOn=on;
 $('speaker').setAttribute('d',on?'M16 8a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14':'m16 10 5 5m0-5-5 5');
 $('audio').title=on?'关闭声音 (M)':'开启声音 (M)';$('audio').setAttribute('aria-label',$('audio').title);
 if(!on||paused){if(ac)ac.suspend();return}
 if(!ac)ac=new AudioContext();
 if(!bank&&!decoding){
   decoding=true;
   ac.decodeAudioData(Uint8Array.from(atob(effectsData.split(',')[1]),c=>c.charCodeAt(0)).buffer).then(data=>{bank=data}).catch(()=>{decoding=false})
 }
 ac.resume();
}
