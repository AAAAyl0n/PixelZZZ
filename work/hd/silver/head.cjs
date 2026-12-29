// Hand-pixelled at the game's unit scale. All six views register at the nape.
const ref=require('../kit/parts.json');
const colors={
 '.':0,K:0x151624,k:0x292937,j:0x414052,a:0x686579,m:0x708094,s:0x97a9ba,c:0xc7d1de,v:0xe5e9f1,i:0xf5f6fa,W:0xfffeff,
 p:0xe8a188,t:0xfac5a5,S:0xffe2c7,F:0xffebcf,E:0x191724,b:0x34202b,o:0xd4751d,r:0xbf601b,w:0xffffff,
 u:0x405258,L:0xc5ef49,l:0x98c832,g:0x597c2c,O:0xff7733,G:0xe7bb76,V:0xaaca54,
 q:0x46333d,n:0x845b57,d:0xb27160,y:0x354155,x:0x536374
};
const parts={};
const put=(id,spec)=>{
 const {w,h,p}=ref[id];
 const rows=spec.trim().split(/\s+/);
 if(rows.length!==h||rows.some(a=>a.length!==w))throw Error(id+' '+w+'x'+h+'\n'+rows.map((r,i)=>i+' '+r.length+' '+r).join('\n'));
 const v=Array.from(rows.join(''),a=>{if(!(a in colors))throw Error(a);return colors[a]});
 parts[id]={w,h,p,v}
};
// Keep the original crown. Leave a single cheek row below the lowered eyes.
put('front',`
.....KKKKK.....
...KKiiWWiKK...
..KkivWWWWikK..
.KjKiWWWWWWKjK.
.KKvWWWWWWivKK.
.KviWWviWWiivK.
KciWWvcvvWWivcK
KcivcStscvWivcK
KkvvcStSScvvcKK
KkKvEESStEEckkK
KLKcwbFFFbwcKLK
KKKswoFFFowsmKK
.KsmStFFFtSmsK.
..kxkqqqqqkxk..
`);
put('profile',`
....KKKKK.....
..KKiWWWiKK...
.KiWWWWWvKjK..
.KiWWWWWivKkK.
KWWWWWiWWivKK.
KiWWWvivWWivvK
KvWWivWivWivcK
KcivcviWivvcKK
.KsEEtcvicKkjK
.KSbwFscvKkkkK
.KFowFtscKLLKK
.KtFFFtscKkkK.
..KtStKsmKKK..
...KkqjykK....
`);
// The near eye sits one row lower. The whites flank the pupil pair,
// with uninterrupted skin between the two irises in both quarter views.
put('angle',`
..............
.....KKKKK....
...KKiWWWiKK..
..KiWWWWWiKjK.
.KiWWWWWWivkK.
.KWWWWiWWWiKK.
KiWWWivWiWWivK
KcivcviWivvcKK
KsEttccvivKkjK
KwbSSEEscvKkkK
KwrFFbwsscKLLK
.KtFFrwSscKkK.
..KtSStKmsKK..
...KKKKKKKK...
`);
// Both diagonals use the same cut of the fringe and jaw. Preserve separate
// editable cells in old atlases. The two unused columns are outside the pivot.
{
 const {w,h,p}=ref.threeRight,src=parts.angle;
 const v=Array(w*h).fill(0);
 for(let y=0;y<h;y++)for(let x=0;x<src.w;x++)
   v[y*w+p[0]+src.p[0]-1-x]=src.v[y*src.w+x];
 parts.threeRight={w,h,p,v}
}
put('back',`
....KKKKKK....
..KKiWWWWiKK..
.KiWWWWWWWiK..
.KWWWWWWWWivK.
KiWWWWWWWWivK.
KviWWWWWWWiicK
KcivWiWWiivvcK
KcvivviivvcKKK
KscivcvvcvKjkK
.KscvcvcsKkkkK
.KmscscsmKLLK.
..KmmmummKKK..
...KKKKKKKK...
`);
put('north',`
....KKKKK.....
..KKiWWWiKK...
.KjKiiWWiiKjK.
.KkviWWWWivkK.
.KKiiWWWWiiKK.
KviWWWWWWWWivK
KciiiWWiiiivcK
KkviivvivvivkK
KjkcvvvcvcckjK
KkkcsccsccckkK
KLKssmsssmsKLK
.KKmmuuummmKK.
..KmmmummmKK..
...KKKKKKK....
`);
// Jaw-length tips. The remaining old long-hair slots are intentionally clear.
for(const id of ['locks','tail','tailShort','tailMove','hairSide','hairFar','tailE','swingTail','holdTail','turnLock','turnTail']){
 const {w,h,p}=ref[id];parts[id]={w,h,p,v:Array(w*h).fill(0)}
}
function tuft(id,rows){
 const o=parts[id];
 rows.forEach((r,y)=>[...r].forEach((ch,x)=>o.v[y*o.w+x]=colors[ch]))
}
tuft('tailShort',['KcvK','KsmK','KmuK','.KK.']);
tuft('hairSide',['KcsK','KmsK','.KuK','..K.']);
tuft('locks',['.KsvsK','.KmscK','..KmuK','...KK.']);
// A lime latch, a stepped charge mark and a bevel on the graphite housing.
tuft('tailMove',['.KKKKK.','KLLLLlK','KajkkjK','KjLLkkK','KjkLLkK','KkjjjkK','.KKKKK.']);
// The two former braid cells store the hip scabbard and its grip.
tuft('tail',[
  'KjkK.','KakK.','KkVK.','KVkK.','KVkK.','KkVK.','KkVK.',
  'KVkK.','KVkK.','KkVK.','KkVK.','KGgK.','KKKK.'
]);
tuft('holdTail',[
  'KKKK.','KakK.','.KjK.','.KkK.','.KjK.','KKKKK','KoOKK','KjaK.','KKKK.'
]);
tuft('turnTail',['KttK','KggK','KLLK','KllK','.KK.']);
module.exports=parts;
