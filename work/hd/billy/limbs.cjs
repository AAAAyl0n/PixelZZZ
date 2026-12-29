// Billy's unlit indexed colours. Pistols point along local +X.
'use strict';
const ink={'.':0,K:0x181622,k:0x282632,d:0x393846,f:0x555563,
 n:0x818596,i:0xbbc4cd,h:0xeef1ed,w:0xfffbf4,
 a:0x6f1e2b,b:0xa42832,r:0xd83b37,R:0xf55b45,H:0xff9666,
 g:0x855b38,G:0xf6be53,y:0xffda40,m:0x822132,
 A:0x52132a,B:0x9f1130,C:0xdc1b34,F:0xff3a40,T:0xff8158};
const parts={};
function sprite(name,x,y,rows){
 const lines=rows.trim().split(/\s+/),w=Math.max(...lines.map(l=>l.length));
 const v=[...lines.map(l=>l.padEnd(w,'.')).join('')].map(c=>{
   if(ink[c]==null)throw Error(name+' '+c);
   return ink[c];
 });
 parts['b_'+name]={w,h:lines.length,p:[x,y],v};
}
sprite('leg',2,1,`
.KKK.
KdffK
KddkK
KddkK
KkdkK
KkkkK
.KKK.
`);
sprite('boot',2,2,`
.KKK..
KkbrK.
KdfdnK
KkkkdK
KniihK
.KKKK.
`);
sprite('shoe',2,2,`
.KKK....
KbrdK...
KkkdfK..
KkkkddKK
KnniiihK
.KKKKKK.
`);
sprite('heel',2,2,`
.KKK.
KdbrK
KkrbK
KdkdK
KniiK
.KKK.
`);
// Keep the seam independent of the foreshortened straight sleeve.
sprite('shoulder',3,2,`
..aaa.
.KRHRa
KrRRrb
Kbrrb.
.Kam..
`);
sprite('wrap',5,1,`
.AAABBBBAA.
ABFTFFFFFCA
.ACCBCCBAA.
..AABBAA...
`);
// Local +X runs from the knot to the notched tail.
sprite('scarf',0,2,`
..AAAAAAAAAAA..
AAFFFFCCFwTFFA.
ACCCCBBCCGCCA..
ABBBBCCBBGCBAA.
.AAAAAAAAAAAABA
`);
sprite('sleeve',2,1,`
.KKK.
KrRRK
KrrbK
Kbbra
KabRK
KrrbK
.KKK.
`);
sprite('glove',2,1,`
.KKK.
KrRaK
KrrbK
KihhK
KndkK
.KdkK
.KKK.
`);
// Offset top sight, slab silver slide, inset red receiver and brass pin.
sprite('gun',2,2,`
..K.......KK.
KKKKKKKKKKKKK
KrRiinnnfffnK
KddkKKKKKKKKK
.KGKkK.......
.KdkK........
.KkK.........
..K..........
`);
module.exports=parts;
