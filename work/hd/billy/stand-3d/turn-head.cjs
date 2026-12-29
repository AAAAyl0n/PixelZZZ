'use strict';
// The four passing views use the same neck pivot and colours as art.cjs.
// Positive yaw turns from front to screen-right. Mirror the opposite turn.
const ink={
 '.':0,K:0x181622,k:0x282632,d:0x393846,f:0x555563,
 n:0x818596,i:0xbbc4cd,h:0xeef1ed,
 s:0x9e9292,v:0xc4b9b4,w:0xefe8e1,W:0xfffdf8,
 b:0xa42832,r:0xd83b37,R:0xf55b45,y:0xffda40,Y:0xffff86
};
function head(yaw,rows){
 const lines=rows.trim().split(/\s+/);
 if(lines.length!==18||lines.some(l=>l.length!==17))
   throw Error('Billy '+yaw+'° '+lines.map((l,i)=>i+' '+l+' '+l.length).join('\n'));
 const v=Array.from(lines.join(''),c=>{
   if(!Object.hasOwn(ink,c))throw Error('Billy '+yaw+'° '+c);
   return ink[c];
 });
 return {p:[8,18],w:17,h:18,v};
}
module.exports=[
 head(22.5,`
......K..........
......KKK........
.....KKvWK.......
..K..KvwWWK.K....
..KKKvvwWWWKK..K.
.KKvKvwvWWWwKKKK.
KKvwvwwvWWWWwwKK.
KsvvwWwvWWWwwwKK.
.KsvwwWvihiwwvK.K
.KKsvvhiKkKihvKKK
..KsvnidfKdfiniK.
.KKvKKkdkKkdKKKK.
..KnrkYykKkyYbK..
..KkbfKYYKYYKdK..
...KknikkKkkfnK..
....KKiKdkdfiK...
......KndkfnK....
.......KKiKK.....
`),
 head(67.5,`
.....K...........
.....KKK.........
....KKwWKK.......
.K..KvwwWKK......
.KK.KvvwWWWK.K...
.KvKKvwWWWWWKKK..
KKvwvvwWWWWWWwKK.
KsvwWwwWWWWwwwKK.
.KsvwwWvwWwihiKK.
KKsvvwwvwwiKkKiK.
.KsvvsvindkdKdfK.
.KKvvKKiKkdkKkKK.
..KvnrrKkYykKkyK.
..KknrbdkKYYKKYK.
...KKkKniKkkKdfK.
....KKKkiKddKiK..
......KKKKdkfK...
........KKiKK....
`),
 head(112.5,`
.....K...........
.....KKK.........
.....KwwKK.......
.K..KwwwWWK..K...
.KK.KvwWWWWKKK...
.KvKKvwWWWWWwKK..
KKvvwwWwWWWWwwKK.
KsvwwWwwWWWWwwKK.
.KsvwwWvwwwwwihKK
KKsvvwwvwwvwiKdKK
.KsvvvsvvvniKdkK.
.KKvvsvvKKiKkkKK.
..KssvvsKnrRKkYK.
...KKnssnrbbkdKK.
....KKKkkbKniKK..
.....KddkKKKiK...
......KKkKdfK....
........KKKK.....
`),
 head(157.5,`
........K........
.......KKK.......
......KwwWK......
.....KwwWWWK.K...
..KKKvwWWWWwKKK..
.KKwwvwwWWWwwvK..
.KvwwWwWWWWwwwwK.
.KKwwWwwwWWWwwKK.
KKsvwwwwvwwwwwvKK
.KsvwvwwwwvvsvihK
.KKsvvsvvwwsvnKK.
..KivssvvsvKnrK..
..KbnsssvsKnrbK..
...KKdKnKnkbKnK..
....KKkdkdKKKK...
.....KdkdkdK.....
......KkkkK......
.......KKK.......
`)
];
