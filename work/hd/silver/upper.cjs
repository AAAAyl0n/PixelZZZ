'use strict';
// Drawn in the original bone-local pixel grid. The torso pivot is the belt.
const palette={
  '.':0, '#':0x151624, k:0x292937, g:0x414052, m:0x686579,
  L:0xc8f64d, l:0xa8dc2e, a:0x63922b,
  o:0xff7733, s:0xffe2c7, t:0xd88c74, w:0xececf2,
  h:0xc1cbda, u:0x495647, n:0x454e49
};
const parts={};
function piece(name,x,y,...rows) {
  const w=rows[0].length,h=rows.length;
  if (!rows.every(r=>r.length===w && [...r].every(p=>Object.hasOwn(palette,p)))) {
    throw Error('Bad sprite row in '+name+' '+rows.join(' / '));
  }
  parts[name]={w,h,p:[x,y],v:[...rows.join('')].map(c=>palette[c]),
    s:{note:'Silver jacket and gloves, hand-pixeled'}};
}
// A raised centre strap crosses the lime yoke and ends over the white top.
piece('bodyF',5,6,
  '..#lLLLl#..',
  '.#lkgLgkl#.',
  '#LlLLLLLlL#',
  '#lnwwLwwnl#',
  '.#kwwgwwk#.',
  '.#ktssstk#.',
  '.####o####.',
  '...........');
// The far arm supplies the outer contour. The visible front panel
// foreshortens by one cell and the near sleeve casts a cool shadow.
const quarter=[
  '..#lLLl#..',
  '.#klgkll#.',
  '.uLLLLLlL#',
  '.gwLwh#ll#',
  '.gwgwhkkk#',
  '.#tsstkk#.',
  '.###ok##..',
  '..........'
];
piece('bodyA',5,6,...quarter);
piece('shoulderSE',3,6,...quarter.map(r=>[...r].reverse().join('')));
// Dynamic profile is west-facing, resting profile is east-facing.
piece('bodyW',4,6,
  '.#lLLl#..',
  '.#LLLll#.',
  '#LLkLLl#.',
  '#www#lk#.',
  '#wwwkkk#.',
  '.#stkk#..',
  '.#og###..',
  '.........');
piece('bodyE',6,6,
  '...#lLLl#..',
  '..#llLLL#..',
  '..#lLLkLL#.',
  '..#kk#www#.',
  '..#kkkwww#.',
  '...#kkts#..',
  '...###go#..',
  '...........');
// Back: short green hood, reflective slash and a black ribbed hem.
piece('bodyB',5,7,
  '...####...',
  '.#llLLll#.',
  '#llLLLLla#',
  '#llkLLLla#',
  '#kkalllkk#',
  '.#kkkkkk#.',
  '..#kkkg#..',
  '..##kgo#..',
  '..........');
piece('bodyN',5,6,
  '..#lLLll#...',
  '.#LLLLLLL#..',
  '#lLLlllLLl#.',
  '#llkk#kkll#.',
  '.#kkkkkkk#..',
  '.#kkkkkk#...',
  '..##gkg##...',
  '............');
piece('nape',6,0,
  '..####...',
  '.#kkkk#..',
  '#kgkkgk#.',
  '.######..');

// The panels continue across the elbow so each moving sleeve reads as a
// single lime shape. A black rib-knit cuff meets the fingerless glove.
piece('sleeveEnd',2,1,
  '.#a.',
  '#lL#',
  '#LL#',
  '#lL#',
  '.ll.');
piece('upperSide',2,1,
  '.#a.',
  '#lL#',
  '#LL#',
  '#lL#',
  '.ll.');
piece('easyUpper',2,1,
  '.Ll.',
  '#LLl',
  '#LL#',
  '#lL#',
  '.ll.');
piece('cuff',2,1,
  '#lL#',
  '#ll#',
  '#kk#',
  '#kk#',
  '.##.');
piece('lowerSide',2,1,
  '#lL#',
  '#ll#',
  '#kk#',
  '#kk#',
  '.##.');
piece('easyFore',2,1,
  '#lL#',
  '#ll#',
  '#kk#',
  '#kk#',
  '.##.');
piece('raisedSleeve',2,1,
  '#lL#',
  '#ag#',
  '#gm#',
  '#kg#',
  '.##.');
piece('armE',3,1,
  '..##',
  '.#lL',
  '.#LL',
  '.#lL',
  '#llk',
  '#kk#',
  '#ts#',
  '.##.');
piece('turnElbow',1,0,
  '##..',
  'LL#.',
  'lL#.',
  'al#.',
  '#gk#',
  '.##.');
piece('turnHand',2,1,
  '.##..',
  '#lL#.',
  '#LL#.',
  '#lL#.',
  '#kk#.',
  '#ksk#',
  '.#tk#',
  '..##.');
piece('knuckle',2,2,
  '.##.',
  '#kg#',
  '#ts#',
  '.##.');
piece('knuckleFar',1,2,
  '.#.',
  '#g#',
  '#ts',
  '.#.');
piece('openHand',2,1,
  '#kg#',
  '#ts#',
  '.##.');
piece('frontGrip',2,2,
  '.##.',
  '#ms#',
  '#gt#',
  '.##.');
piece('rearGrip',2,2,
  '.##.',
  '#gt#',
  '#kt#',
  '.##.');
module.exports=parts;
